const prisma = require("../lib/prisma");

const VEHICLE_TIER = { BODA: 1, BAJAJI: 2, PICKUP: 3, TRUCK: 4 };

function normalize(value) {
  return String(value || "").trim().toUpperCase();
}

function normalizeArea(value) {
  return String(value || "").trim().toLowerCase();
}

function normalizeVehicle(value) {
  const normalized = normalize(value).replace("BODABODA", "BODA");
  if (normalized === "BODA" || normalized === "BAJAJI" || normalized === "PICKUP" || normalized === "TRUCK") {
    return normalized;
  }
  return normalized;
}

function parseRoutes(routes) {
  return String(routes || "")
    .split(",")
    .map((route) => normalizeArea(route))
    .filter(Boolean);
}

function routeIncludes(driver, area) {
  return parseRoutes(driver.routes).includes(normalizeArea(area));
}

function vehicleSuitable(driverVehicle, requiredVehicle) {
  const driverTier = VEHICLE_TIER[normalizeVehicle(driverVehicle)] || 0;
  const requiredTier = VEHICLE_TIER[normalizeVehicle(requiredVehicle)] || 0;
  return driverTier >= requiredTier;
}

function scoreDriver(driver, cargo) {
  const samePickupAreaBonus = normalizeArea(driver.currentArea) === normalizeArea(cargo.pickupArea) ? 25 : 0;
  const routeMatchBonus = routeIncludes(driver, cargo.dropoffArea) ? 20 : 0;
  const vehicleMatchBonus = normalizeVehicle(driver.vehicleType) === normalizeVehicle(cargo.requiredVehicle) ? 15 : 8;
  const ratio = driver.capacityKg > 0 ? cargo.weightKg / driver.capacityKg : 0;
  const capacityFitBonus = Math.max(0, Math.round((1 - Math.abs(0.75 - ratio)) * 15));
  const completedJobsBonus = Math.min(Number(driver.completedJobs) || 0, 50) * 0.4;
  const verifiedBonus = driver.isVerified ? 10 : 0;
  const returnTripBonus = normalizeArea(driver.currentArea) === normalizeArea(cargo.dropoffArea) && routeIncludes(driver, cargo.pickupArea) ? 10 : 0;
  const cancellationPenalty = (Number(driver.cancelledJobs) || 0) * 4;

  const score =
    (Number(driver.trustScore) || 0) +
    samePickupAreaBonus +
    routeMatchBonus +
    vehicleMatchBonus +
    capacityFitBonus +
    completedJobsBonus +
    verifiedBonus +
    returnTripBonus -
    cancellationPenalty;

  return {
    score: Math.round(score * 100) / 100,
    breakdown: {
      trustScore: Number(driver.trustScore) || 0,
      samePickupAreaBonus,
      routeMatchBonus,
      vehicleMatchBonus,
      capacityFitBonus,
      completedJobsBonus,
      verifiedBonus,
      returnTripBonus,
      cancellationPenalty,
    },
  };
}

function isEligible(driver, cargo) {
  if (driver.status !== "AVAILABLE") return false;
  if ((Number(driver.capacityKg) || 0) < (Number(cargo.weightKg) || 0)) return false;
  if (!vehicleSuitable(driver.vehicleType, cargo.requiredVehicle)) return false;
  if (!routeIncludes(driver, cargo.dropoffArea)) return false;
  return true;
}

async function rankDriversForCargo(cargo, limit = 3, db = prisma) {
  const drivers = await db.driver.findMany({ where: { status: "AVAILABLE" } });

  return drivers
    .filter((driver) => isEligible(driver, cargo))
    .map((driver) => {
      const result = scoreDriver(driver, cargo);
      return { driver, score: result.score, breakdown: result.breakdown };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

module.exports = {
  VEHICLE_TIER,
  normalizeVehicle,
  parseRoutes,
  routeIncludes,
  vehicleSuitable,
  isEligible,
  scoreDriver,
  rankDriversForCargo,
};
