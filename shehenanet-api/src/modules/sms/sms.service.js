const prisma = require("../../lib/prisma");
const ApiError = require("../../utils/ApiError");
const logger = require("../../utils/logger");
const { normalizePhone } = require("../../utils/formatPhone");
const { sendSms } = require("../../services/africastalking.service");
const { isValidOtp } = require("../../services/otp.service");
const { recordRevenue } = require("../../services/revenue.service");
const { deductCargoDeliveryFee } = require("../../services/wallet.service");
const { createEvent } = require("../events/event.service");
const { findDriverByPhone } = require("../drivers/driver.service");
const { parseSmsCommand, helpMessage } = require("./sms.parser");
const { expireOverdueOffers, releaseDriverIfNoPendingOffers, refreshCargoAfterOfferExpiry } = require("../offers/offer.service");

function inboundProviderMessageId(payload) {
  return payload.id || payload.messageId || payload.messageid || payload.linkId || null;
}

function inboundPhone(payload) {
  return payload.from || payload.phone || payload.msisdn || payload.sender || "";
}

function inboundText(payload) {
  return payload.text || payload.message || payload.body || "";
}

async function saveInboundLog(payload) {
  const providerMessageId = inboundProviderMessageId(payload);
  const phone = normalizePhone(inboundPhone(payload));
  const message = inboundText(payload);

  if (providerMessageId) {
    const existing = await prisma.smsLog.findFirst({ where: { direction: "INBOUND", providerMessageId } });
    if (existing) return { duplicate: true, log: existing };
  }

  try {
    const log = await prisma.smsLog.create({
      data: {
        direction: "INBOUND",
        phone,
        message,
        provider: "africastalking",
        providerMessageId,
        status: "RECEIVED",
        rawPayload: payload,
      },
    });
    return { duplicate: false, log };
  } catch (err) {
    logger.warn("Could not save inbound SMS log", { error: err.message });
    return { duplicate: false, log: null };
  }
}

async function sendDriverReply(driverOrPhone, message) {
  const phone = typeof driverOrPhone === "string" ? driverOrPhone : driverOrPhone.phone;
  await safeSendSms(phone, message);
}

async function sendDriverRegistrationSms(driver) {
  const congratsMessage = `Karibu ${driver.name}! Umesajiliwa kwa ShehenaNet kama dereva. Akaunti yako kwa ${driver.vehicleType} imefungua. Asante!`;
  const depositMessage = `Karibu ${driver.name}!ShehenaNet. Ili kuanza kupokea kazi, tafadhali weka pesa kwenye akaunti yako kupitia USSD. *384*23842# > 1 > 6`;
  
  await safeSendSms(driver.phone, congratsMessage);
  await new Promise((resolve) => setTimeout(resolve, 500));
  await safeSendSms(driver.phone, depositMessage);
}

async function safeSendSms(to, message) {
  try {
    await sendSms(to, message);
  } catch (err) {
    logger.warn("SMS notification failed after business state update", { to, error: err.message });
  }
}

function vehicleLabel(driver) {
  return `${driver.vehicleType}${driver.plateNumber ? ` ${driver.plateNumber}` : ""}`;
}

async function acceptOffer(driver, code) {
  await expireOverdueOffers();

  const initialCargo = await prisma.cargo.findUnique({ where: { code }, include: { assignedDriver: true } });
  if (!initialCargo) return { ok: false, reply: `Mzigo #${code} haupatikani.` };

  if (initialCargo.assignedDriverId === driver.id && ["ASSIGNED", "PICKED_UP", "DELIVERED"].includes(initialCargo.status)) {
    return { ok: true, reply: `Tayari umepewa kazi #${code}.` };
  }

  if (!["OFFERED", "PENDING"].includes(initialCargo.status)) {
    return { ok: false, reply: `Samahani, #${code} tayari imechukuliwa au haipatikani.` };
  }

  const result = await prisma.$transaction(async (tx) => {
    const cargo = await tx.cargo.findUnique({ where: { code }, include: { assignedDriver: true } });
    if (!cargo) return { type: "NOT_FOUND" };

    if (cargo.assignedDriverId === driver.id && ["ASSIGNED", "PICKED_UP", "DELIVERED"].includes(cargo.status)) {
      return { type: "IDEMPOTENT", cargo };
    }

    if (!["OFFERED", "PENDING"].includes(cargo.status) || cargo.assignedDriverId) {
      return { type: "TAKEN", cargo };
    }

    const offer = await tx.offer.findFirst({ where: { cargoId: cargo.id, driverId: driver.id } });
    if (!offer) return { type: "NO_OFFER", cargo };

    if (offer.status === "ACCEPTED") return { type: "IDEMPOTENT", cargo };
    if (offer.status !== "PENDING") return { type: "OFFER_CLOSED", cargo, offer };

    if (offer.expiresAt <= new Date()) {
      await tx.offer.update({ where: { id: offer.id }, data: { status: "EXPIRED", respondedAt: new Date() } });
      await releaseDriverIfNoPendingOffers(driver.id, tx);
      return { type: "EXPIRED", cargo };
    }

    const assigned = await tx.cargo.updateMany({
      where: { id: cargo.id, assignedDriverId: null, status: { in: ["OFFERED", "PENDING"] } },
      data: { status: "ASSIGNED", assignedDriverId: driver.id },
    });

    if (assigned.count !== 1) {
      const fresh = await tx.cargo.findUnique({ where: { id: cargo.id }, include: { assignedDriver: true } });
      return fresh?.assignedDriverId === driver.id ? { type: "IDEMPOTENT", cargo: fresh } : { type: "TAKEN", cargo: fresh };
    }

    await tx.offer.update({ where: { id: offer.id }, data: { status: "ACCEPTED", respondedAt: new Date() } });
    const otherOffers = await tx.offer.findMany({ where: { cargoId: cargo.id, driverId: { not: driver.id }, status: "PENDING" } });
    await tx.offer.updateMany({ where: { cargoId: cargo.id, driverId: { not: driver.id }, status: "PENDING" }, data: { status: "EXPIRED", respondedAt: new Date() } });
    await tx.driver.update({ where: { id: driver.id }, data: { status: "ASSIGNED" } });

    for (const otherOffer of otherOffers) {
      await releaseDriverIfNoPendingOffers(otherOffer.driverId, tx);
    }

    await createEvent({ cargoId: cargo.id, driverId: driver.id, eventType: "DRIVER_ACCEPTED", note: `Driver ${driver.name} accepted ${cargo.code}` }, tx);

    const updatedCargo = await tx.cargo.findUnique({ where: { id: cargo.id }, include: { assignedDriver: true } });
    return { type: "ASSIGNED", cargo: updatedCargo };
  });

  if (result.type === "NOT_FOUND") return { ok: false, reply: `Mzigo #${code} haupatikani.` };
  if (result.type === "TAKEN") return { ok: false, reply: `Samahani, #${code} tayari imechukuliwa na dereva mwingine.` };
  if (result.type === "NO_OFFER") return { ok: false, reply: `Huna offer ya kazi #${code}.` };
  if (result.type === "OFFER_CLOSED") return { ok: false, reply: `Offer ya #${code} imefungwa (${result.offer.status}).` };
  if (result.type === "EXPIRED") return { ok: false, reply: `Offer ya #${code} imeisha muda wake.` };
  if (result.type === "IDEMPOTENT") return { ok: true, reply: `Tayari umepewa kazi #${code}.` };

  const cargo = result.cargo;
  await safeSendSms(
    cargo.customerPhone,
    `Dereva ${driver.name} (${vehicleLabel(driver)}) amekubali mzigo wako #${cargo.code}. Simu: ${driver.phone}. OTP ya delivery: ${cargo.otp}.`
  );

  return {
    ok: true,
    cargo,
    reply: `#${cargo.code} ni yako! Chukua mzigo: ${cargo.pickupArea} -> ${cargo.dropoffArea}. Mteja: ${cargo.customerPhone}. Tuma PICKED ${cargo.code} ukishachukua.`,
  };
}

async function rejectOffer(driver, code) {
  await expireOverdueOffers();
  const cargo = await prisma.cargo.findUnique({ where: { code } });
  if (!cargo) return { ok: false, reply: `Mzigo #${code} haupatikani.` };

  const offer = await prisma.offer.findFirst({ where: { cargoId: cargo.id, driverId: driver.id } });
  if (!offer) return { ok: false, reply: `Huna offer ya kazi #${code}.` };
  if (offer.status !== "PENDING") return { ok: true, reply: `Offer ya #${code} tayari iko ${offer.status}.` };

  await prisma.$transaction(async (tx) => {
    await tx.offer.update({ where: { id: offer.id }, data: { status: "REJECTED", respondedAt: new Date() } });
    await releaseDriverIfNoPendingOffers(driver.id, tx);
    await refreshCargoAfterOfferExpiry(cargo.id, tx);
    await createEvent({ cargoId: cargo.id, driverId: driver.id, eventType: "OFFER_REJECTED", note: `${driver.name} rejected ${cargo.code}` }, tx);
  });

  return { ok: true, reply: `Umekataa kazi #${code}. Tutakutumia kazi nyingine ikipatikana.` };
}

async function confirmPickup(driver, code) {
  const cargo = await prisma.cargo.findUnique({ where: { code } });
  if (!cargo) return { ok: false, reply: `Mzigo #${code} haupatikani.` };
  if (cargo.assignedDriverId !== driver.id) return { ok: false, reply: `#${code} haijapangiwa wewe.` };
  if (cargo.status === "PICKED_UP" || cargo.status === "DELIVERED") return { ok: true, reply: `Pickup ya #${code} tayari imethibitishwa.` };
  if (cargo.status !== "ASSIGNED") return { ok: false, reply: `#${code} haiko kwenye hali ya kuchukuliwa.` };

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.cargo.updateMany({ where: { id: cargo.id, assignedDriverId: driver.id, status: "ASSIGNED" }, data: { status: "PICKED_UP" } });
    if (updated.count !== 1) return null;
    await tx.driver.update({ where: { id: driver.id }, data: { status: "IN_TRANSIT" } });
    await createEvent({ cargoId: cargo.id, driverId: driver.id, eventType: "PICKED_UP", note: "Cargo picked up" }, tx);
    return tx.cargo.findUnique({ where: { id: cargo.id } });
  });

  if (!result) return { ok: false, reply: `#${code} haikuweza kuthibitishwa. Jaribu tena.` };

  await safeSendSms(cargo.customerPhone, `Mzigo wako #${cargo.code} umechukuliwa na ${driver.name} na uko njiani kwenda ${cargo.dropoffArea}.`);
  await safeSendSms(driver.phone, `OTP ya delivery kwa #${cargo.code}: ${cargo.otp}. Tuma DELIVER ${cargo.code} ${cargo.otp} ukifika kwenye drop-off.`);
  return { ok: true, cargo: result, reply: `Umethibitisha kuchukua #${cargo.code}. Ukifika, tuma DELIVER ${cargo.code} <OTP>.` };
}

async function confirmDelivery(driver, code, otp) {
  const cargo = await prisma.cargo.findUnique({ where: { code } });
  if (!cargo) return { ok: false, reply: `Mzigo #${code} haupatikani.` };
  if (cargo.assignedDriverId !== driver.id) return { ok: false, reply: `#${code} haijapangiwa wewe.` };
  if (cargo.status === "DELIVERED") return { ok: true, reply: `#${code} tayari imethibitishwa delivered.` };
  if (cargo.status !== "PICKED_UP") return { ok: false, reply: `#${code} bado haiko tayari kuthibitishwa delivery.` };

  if (!isValidOtp(cargo.otp, otp)) {
    await createEvent({ cargoId: cargo.id, driverId: driver.id, eventType: "OTP_FAILED", note: "Driver submitted invalid OTP", metadata: { providedOtp: otp } });
    return { ok: false, reply: `OTP sio sahihi kwa #${code}. Tafadhali hakiki na mteja.` };
  }

  const result = await prisma.$transaction(async (tx) => {
    const delivered = await tx.cargo.updateMany({ where: { id: cargo.id, assignedDriverId: driver.id, status: "PICKED_UP" }, data: { status: "DELIVERED" } });
    if (delivered.count !== 1) return null;

    const freshDriver = await tx.driver.findUnique({ where: { id: driver.id } });
    await tx.driver.update({
      where: { id: driver.id },
      data: { status: "AVAILABLE", completedJobs: { increment: 1 }, trustScore: Math.min((freshDriver?.trustScore || 0) + 1, 100) },
    });

    const savedCargo = await tx.cargo.findUnique({ where: { id: cargo.id } });
    await recordRevenue(tx, savedCargo);
    await createEvent({ cargoId: cargo.id, driverId: driver.id, eventType: "DELIVERED", note: "Delivery confirmed by OTP" }, tx);
    return savedCargo;
  });

  if (!result) return { ok: false, reply: `#${code} haikuweza kufungwa. Jaribu tena.` };

  // Deduct commission from driver's wallet
  try {
    await deductCargoDeliveryFee(driver.id, cargo.code, cargo.commission);
  } catch (err) {
    logger.warn("Could not deduct commission from wallet", { driverId: driver.id, cargoCode: cargo.code, error: err.message });
    // Don't fail delivery if wallet deduction fails, just log it
  }

  await safeSendSms(cargo.customerPhone, `Delivery ya #${cargo.code} imethibitishwa. Asante kutumia ShehenaNet.`);
  return { ok: true, cargo: result, reply: `Delivery #${cargo.code} imekamilika. Kumeza: TZS ${cargo.driverEarning} (net baada ya kumeza TZS ${cargo.commission}).` };
}

async function setAvailable(driver, currentArea) {
  if (!currentArea) return { ok: false, reply: "Tuma AVAILABLE ENEO, mfano AVAILABLE KARIAKOO." };
  if (driver.status === "SUSPENDED") return { ok: false, reply: "Akaunti yako imesimamishwa. Wasiliana na ShehenaNet." };

  await prisma.driver.update({ where: { id: driver.id }, data: { status: "AVAILABLE", currentArea } });
  return { ok: true, reply: `Uko AVAILABLE eneo la ${currentArea}. Tutakutumia kazi ikipatikana.` };
}

async function setOffline(driver) {
  if (driver.status === "SUSPENDED") return { ok: false, reply: "Akaunti yako imesimamishwa. Wasiliana na ShehenaNet." };
  await prisma.driver.update({ where: { id: driver.id }, data: { status: "OFFLINE" } });
  return { ok: true, reply: "Uko OFFLINE. Tuma AVAILABLE ENEO ukiwa tayari kupata kazi." };
}

async function handleDriverCommand(driver, command) {
  if (command.type === "YES") {
    if (!command.code) return { ok: false, reply: "Tuma YES pamoja na code, mfano YES SN204." };
    return acceptOffer(driver, command.code);
  }
  if (command.type === "NO") {
    if (!command.code) return { ok: false, reply: "Tuma NO pamoja na code, mfano NO SN204." };
    return rejectOffer(driver, command.code);
  }
  if (command.type === "PICKED") {
    if (!command.code) return { ok: false, reply: "Tuma PICKED pamoja na code, mfano PICKED SN204." };
    return confirmPickup(driver, command.code);
  }
  if (command.type === "DELIVER") {
    if (!command.code || !command.otp) return { ok: false, reply: "Tuma DELIVER CODE OTP, mfano DELIVER SN204 8392." };
    return confirmDelivery(driver, command.code, command.otp);
  }
  if (command.type === "AVAILABLE") return setAvailable(driver, command.currentArea);
  if (command.type === "OFFLINE") return setOffline(driver);
  if (command.type === "HELP") return { ok: true, reply: helpMessage() };
  return { ok: false, reply: helpMessage() };
}

async function handleIncomingSms(payload) {
  const phone = normalizePhone(inboundPhone(payload));
  const text = inboundText(payload);
  const inboundLog = await saveInboundLog(payload);

  if (inboundLog.duplicate) {
    return { duplicate: true, message: "Duplicate SMS ignored" };
  }

  const command = parseSmsCommand(text);

  if (command.type === "HELP") {
    await sendDriverReply(phone, helpMessage());
    return { command, reply: helpMessage() };
  }

  const driver = await findDriverByPhone(phone);
  if (!driver) {
    const reply = "Namba yako haijasajiliwa ShehenaNet. Tumia USSD kujiandikisha au wasiliana na operator.";
    await sendDriverReply(phone, reply);
    return { command, reply, driver: null };
  }

  const result = await handleDriverCommand(driver, command);
  await sendDriverReply(driver, result.reply);
  return { command, driverId: driver.id, ...result };
}

async function listSmsLogs(query = {}) {
  const take = Math.min(Number(query.limit) || 100, 500);
  const where = {};
  if (query.direction) where.direction = String(query.direction).toUpperCase();
  if (query.phone) where.phone = normalizePhone(query.phone);

  const logs = await prisma.smsLog.findMany({ where, orderBy: { createdAt: "desc" }, take });
  return { logs, count: logs.length };
}

module.exports = {
  handleIncomingSms,
  handleDriverCommand,
  acceptOffer,
  rejectOffer,
  confirmPickup,
  confirmDelivery,
  setAvailable,
  setOffline,
  listSmsLogs,
  sendDriverRegistrationSms,
};
