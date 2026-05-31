function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function normalizePhone(value) {
  const digits = digitsOnly(value);
  if (!digits) return "";

  if (digits.startsWith("255")) return `+${digits}`;
  if (digits.startsWith("0") && digits.length >= 10) return `+255${digits.slice(1)}`;
  if (digits.length === 9) return `+255${digits}`;
  return value && String(value).trim().startsWith("+") ? String(value).trim() : `+${digits}`;
}

function phoneCandidates(value) {
  const normalized = normalizePhone(value);
  const digits = digitsOnly(normalized);
  const last9 = digits.slice(-9);
  const candidates = new Set([String(value || "").trim(), normalized, digits, `0${last9}`, `255${last9}`, `+255${last9}`]);
  return [...candidates].filter(Boolean);
}

module.exports = { digitsOnly, normalizePhone, phoneCandidates };
