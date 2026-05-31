const africastalking = require("africastalking");
const env = require("../config/env");
const prisma = require("../lib/prisma");
const logger = require("../utils/logger");
const { normalizePhone } = require("../utils/formatPhone");

let smsClient;

function shouldSendRealSms() {
  return env.AT_ENABLE_REAL_SMS && !env.SMS_SIMULATION_MODE;
}

function getClient() {
  if (!shouldSendRealSms()) return null;
  if (!env.AT_USERNAME || !env.AT_API_KEY) {
    throw new Error("Africa's Talking credentials are not configured");
  }
  if (!smsClient) {
    smsClient = africastalking({ username: env.AT_USERNAME, apiKey: env.AT_API_KEY }).SMS;
  }
  return smsClient;
}

function extractProviderMessageId(result) {
  return (
    result?.SMSMessageData?.Recipients?.[0]?.messageId ||
    result?.SMSMessageData?.Recipients?.[0]?.messageid ||
    result?.messageId ||
    null
  );
}

async function saveOutboundLog({ to, message, status, providerMessageId = null, rawPayload = null }) {
  try {
    await prisma.smsLog.create({
      data: {
        direction: "OUTBOUND",
        phone: normalizePhone(to),
        message,
        provider: shouldSendRealSms() ? "africastalking" : "simulation",
        providerMessageId,
        status,
        rawPayload,
      },
    });
  } catch (err) {
    logger.warn("Failed to save outbound SMS log", { error: err.message });
  }
}

async function sendSms(to, message) {
  const normalizedTo = normalizePhone(to);

  if (!shouldSendRealSms()) {
    logger.info("Simulated SMS", { to: normalizedTo, message });
    await saveOutboundLog({ to: normalizedTo, message, status: "SIMULATED" });
    return { simulated: true, to: normalizedTo, messageId: null };
  }

  try {
    const result = await getClient().send({
      to: [normalizedTo],
      message,
      ...(env.AT_SENDER_ID ? { from: env.AT_SENDER_ID } : {}),
    });
    const providerMessageId = extractProviderMessageId(result);
    await saveOutboundLog({ to: normalizedTo, message, status: "SENT", providerMessageId, rawPayload: result });
    return { simulated: false, to: normalizedTo, messageId: providerMessageId, raw: result };
  } catch (err) {
    logger.error("Africa's Talking SMS send failed", { to: normalizedTo, error: err.message });
    await saveOutboundLog({ to: normalizedTo, message, status: "FAILED", rawPayload: { error: err.message } });
    throw err;
  }
}

module.exports = { sendSms, shouldSendRealSms };
