const DEFAULT_BASE_FARE = 3000;
const DEFAULT_PER_KM = 1200;
const DEFAULT_MIN_FARE = 5000;
const DEFAULT_MAX_FARE = 50000;
const DEFAULT_ROUNDING = 500;

const AREA_COORDINATES = {
  kariakoo: { lat: -6.8194, lng: 39.2816 },
  posta: { lat: -6.8155, lng: 39.2894 },
  kivukoni: { lat: -6.7932, lng: 39.2891 },
  masaki: { lat: -6.7586, lng: 39.2671 },
  oysterbay: { lat: -6.7492, lng: 39.2758 },
  mwenge: { lat: -6.7739, lng: 39.2465 },
  sinza: { lat: -6.7866, lng: 39.2367 },
  ubungo: { lat: -6.7981, lng: 39.2218 },
  tabata: { lat: -6.8297, lng: 39.2316 },
  ilala: { lat: -6.8422, lng: 39.2606 },
  temeke: { lat: -6.8252, lng: 39.2934 },
  changombe: { lat: -6.8558, lng: 39.2708 },
  mbezi: { lat: -6.7636, lng: 39.2054 },
  kimara: { lat: -6.7565, lng: 39.1817 },
  tegeta: { lat: -6.7136, lng: 39.2017 },
  mjimwema: { lat: -6.8416, lng: 39.3101 },
  mwalimu: { lat: -6.8178, lng: 39.3274 },
  kigamboni: { lat: -6.7801, lng: 39.3178 },
  airport: { lat: -6.8717, lng: 39.2026 },
};

function normalizeArea(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/['’]/g, "");
}

function resolveAreaCoords(area) {
  const normalized = normalizeArea(area);
  return AREA_COORDINATES[normalized] || null;
}

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(a, b) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);

  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const hav = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(hav));
}

function roundToNearest(value, step = DEFAULT_ROUNDING) {
  return Math.round(value / step) * step;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function estimateDistanceKm(pickupArea, dropoffArea) {
  const pickup = resolveAreaCoords(pickupArea);
  const dropoff = resolveAreaCoords(dropoffArea);

  if (!pickup || !dropoff) return null;
  const distance = haversineKm(pickup, dropoff);
  return Math.max(1, Math.round(distance * 10) / 10);
}

function estimateDeliveryPrice(pickupArea, dropoffArea, weightKg = 0) {
  const distanceKm = estimateDistanceKm(pickupArea, dropoffArea);
  const distanceFactor = distanceKm === null ? 8 : distanceKm;
  const weight = Math.max(0, Number(weightKg) || 0);

  const rawPrice = DEFAULT_BASE_FARE + distanceFactor * DEFAULT_PER_KM + weight * 15;
  const rounded = roundToNearest(rawPrice);
  const estimatedPrice = clamp(rounded, DEFAULT_MIN_FARE, DEFAULT_MAX_FARE);

  return {
    distanceKm,
    estimatedPrice,
    breakdown: {
      baseFare: DEFAULT_BASE_FARE,
      perKm: DEFAULT_PER_KM,
      weightFactor: weight * 15,
      rounded,
      minFare: DEFAULT_MIN_FARE,
      maxFare: DEFAULT_MAX_FARE,
    },
  };
}

module.exports = {
  estimateDistanceKm,
  estimateDeliveryPrice,
};
