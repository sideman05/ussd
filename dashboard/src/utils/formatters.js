export function formatNumber(value) {
  return new Intl.NumberFormat("en-TZ").format(Number(value) || 0);
}

export function formatCurrency(value) {
  return new Intl.NumberFormat("en-TZ", {
    style: "currency",
    currency: "TZS",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("en-TZ", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatStatusLabel(status) {
  if (!status) return "Unknown";
  return String(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatVehicle(vehicle) {
  if (!vehicle) return "-";
  const normalized = String(vehicle).toLowerCase();
  if (normalized === "bodaboda") return "boda";
  return normalized;
}

export function initials(name) {
  return String(name || "SN")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
