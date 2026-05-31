function normalizeText(text) {
  return String(text || "").trim().replace(/\s+/g, " ");
}

function parseSmsCommand(text) {
  const normalized = normalizeText(text);
  const parts = normalized.split(" ").filter(Boolean);
  const command = String(parts[0] || "").toUpperCase();

  if (!command || command === "HELP") return { type: "HELP" };

  if (["YES", "NO", "PICKED"].includes(command)) {
    return { type: command, code: String(parts[1] || "").toUpperCase() };
  }

  if (command === "DELIVER") {
    return { type: "DELIVER", code: String(parts[1] || "").toUpperCase(), otp: parts[2] || "" };
  }

  if (command === "AVAILABLE") {
    return { type: "AVAILABLE", currentArea: parts.slice(1).join(" ") };
  }

  if (command === "OFFLINE") return { type: "OFFLINE" };

  return { type: "UNKNOWN", raw: normalized };
}

function helpMessage() {
  return "ShehenaNet commands: YES SN204, NO SN204, PICKED SN204, DELIVER SN204 8392, AVAILABLE KARIAKOO, OFFLINE.";
}

module.exports = { normalizeText, parseSmsCommand, helpMessage };
