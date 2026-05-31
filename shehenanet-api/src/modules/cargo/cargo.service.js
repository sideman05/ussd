const prisma = require("../../lib/prisma");
const env = require("../../config/env");
const ApiError = require("../../utils/ApiError");
const { normalizePhone } = require("../../utils/formatPhone");
const { generateOtp, generateCargoCode } = require("../../services/otp.service");
const { calculateRevenue } = require("../../services/revenue.service");
const { rankDriversForCargo } = require("../../services/matching.service");
const { sendSms } = require("../../services/africastalking.service");
const { createEvent, listCargoEvents } = require("../events/event.service");
const { expireOverdueOffers, releaseDriverIfNoPendingOffers } = require("../offers/offer.service");

const cargoInclude = {
  assignedDriver: { select: { id: true, name: true, phone: true, vehicleType: true, plateNumber: true } },
  createdBy: { select: { id: true, name: true, email: true, role: true } },
};

function sanitizeCargo(cargo, includeOtp = false) {
  if (!cargo) return cargo;
  if (includeOtp) return cargo;
  const { otp, ...safeCargo } = cargo;
  return safeCargo;
}

function offerSmsMessage(cargo) {
  return `Kazi mpya #${cargo.code}: ${cargo.pickupArea} -> ${cargo.dropoffArea}, ${cargo.weightKg}kg, TZS ${cargo.price}. Reply YES ${cargo.code} ndani ya dakika ${env.OFFER_EXPIRY_MINUTES} kukubali.`;
}

async function sendOfferSms(offers) {
  const results = [];

  for (const offer of offers) {
    const message = offerSmsMessage(offer.cargo);
    try {
      const sent = await sendSms(offer.driver.phone, message);
      if (sent.messageId) {
        await prisma.offer.update({ where: { id: offer.id }, data: { smsMessageId: sent.messageId } });
      }
      results.push({ offerId: offer.id, status: sent.simulated ? "SIMULATED" : "SENT", messageId: sent.messageId });
    } catch (err) {
      results.push({ offerId: offer.id, status: "FAILED", error: err.message });
    }
  }

  return results;
}

async function listCargo(filters = {}) {
  await expireOverdueOffers();
  const where = {};
  if (filters.status) where.status = filters.status;

  const cargo = await prisma.cargo.findMany({ where, orderBy: { createdAt: "desc" }, include: cargoInclude });
  return { cargo: cargo.map((item) => sanitizeCargo(item, false)), count: cargo.length };
}

async function getCargoByCode(code, includeOtp = true) {
  await expireOverdueOffers();
  const cargo = await prisma.cargo.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      ...cargoInclude,
      offers: { orderBy: { sentAt: "desc" }, include: { driver: { select: { id: true, name: true, phone: true, vehicleType: true } } } },
      revenue: true,
    },
  });

  if (!cargo) throw new ApiError(404, "Cargo not found");
  return sanitizeCargo(cargo, includeOtp);
}

async function createCargo(input, createdById) {
  const amounts = calculateRevenue(input.price);

  const result = await prisma.$transaction(async (tx) => {
    const code = await generateCargoCode(tx);
    const otp = generateOtp();

    const cargo = await tx.cargo.create({
      data: {
        code,
        pickupArea: input.pickupArea,
        dropoffArea: input.dropoffArea,
        weightKg: Number(input.weightKg),
        requiredVehicle: input.requiredVehicle,
        price: Number(input.price),
        commission: amounts.commissionAmount,
        driverEarning: amounts.driverAmount,
        customerPhone: normalizePhone(input.customerPhone),
        customerName: input.customerName || null,
        receiverPhone: input.receiverPhone ? normalizePhone(input.receiverPhone) : null,
        description: input.description || null,
        status: "PENDING",
        otp,
        createdById,
      },
    });

    await createEvent({ cargoId: cargo.id, eventType: "CARGO_CREATED", note: `Cargo ${cargo.code} created`, metadata: { code: cargo.code } }, tx);

    const ranked = await rankDriversForCargo(cargo, 3, tx);
    const expiresAt = new Date(Date.now() + env.OFFER_EXPIRY_MINUTES * 60 * 1000);
    const offers = [];
    const selectedDrivers = [];

    for (const candidate of ranked) {
      const updated = await tx.driver.updateMany({ where: { id: candidate.driver.id, status: "AVAILABLE" }, data: { status: "OFFERED_JOB" } });
      if (updated.count !== 1) continue;

      const offer = await tx.offer.create({
        data: { cargoId: cargo.id, driverId: candidate.driver.id, status: "PENDING", score: candidate.score, expiresAt },
        include: { cargo: true, driver: true },
      });

      offers.push(offer);
      selectedDrivers.push({ ...candidate.driver, score: candidate.score, breakdown: candidate.breakdown });
    }

    const updatedCargo = offers.length > 0 ? await tx.cargo.update({ where: { id: cargo.id }, data: { status: "OFFERED" } }) : cargo;

    if (offers.length > 0) {
      await createEvent({ cargoId: cargo.id, eventType: "OFFERS_SENT", note: `${offers.length} SMS offer(s) queued`, metadata: { offerIds: offers.map((offer) => offer.id) } }, tx);
    }

    return { cargo: updatedCargo, selectedDrivers, offers };
  });

  const smsResults = await sendOfferSms(result.offers);
  const cargo = await getCargoByCode(result.cargo.code, true);

  return {
    cargo,
    selectedDrivers: result.selectedDrivers,
    offers: result.offers.map((offer) => ({ id: offer.id, driverId: offer.driverId, score: offer.score, status: offer.status, expiresAt: offer.expiresAt })),
    smsResults,
  };
}

async function cancelCargo(code, reason = "Cancelled by operator") {
  const cargo = await prisma.cargo.findUnique({ where: { code: code.toUpperCase() }, include: { offers: true } });
  if (!cargo) throw new ApiError(404, "Cargo not found");
  if (["DELIVERED", "CANCELLED"].includes(cargo.status)) throw new ApiError(409, `Cargo is already ${cargo.status}`);

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.cargo.update({ where: { id: cargo.id }, data: { status: "CANCELLED" }, include: cargoInclude });
    await tx.offer.updateMany({ where: { cargoId: cargo.id, status: "PENDING" }, data: { status: "EXPIRED", respondedAt: new Date() } });

    const driverIds = new Set(cargo.offers.map((offer) => offer.driverId));
    for (const driverId of driverIds) {
      await releaseDriverIfNoPendingOffers(driverId, tx);
    }

    if (cargo.assignedDriverId) {
      await tx.driver.updateMany({ where: { id: cargo.assignedDriverId, status: { in: ["ASSIGNED", "IN_TRANSIT"] } }, data: { status: "AVAILABLE", cancelledJobs: { increment: 1 } } });
    }

    await createEvent({ cargoId: cargo.id, driverId: cargo.assignedDriverId, eventType: "CANCELLED", note: reason }, tx);
    return saved;
  });

  return sanitizeCargo(updated, true);
}

async function getCargoEvents(code) {
  const cargo = await prisma.cargo.findUnique({ where: { code: code.toUpperCase() } });
  if (!cargo) throw new ApiError(404, "Cargo not found");
  const events = await listCargoEvents(cargo.id);
  return { cargo: sanitizeCargo(cargo, false), events };
}

async function getCargoOffers(code) {
  await expireOverdueOffers();
  const cargo = await prisma.cargo.findUnique({ where: { code: code.toUpperCase() } });
  if (!cargo) throw new ApiError(404, "Cargo not found");
  const offers = await prisma.offer.findMany({
    where: { cargoId: cargo.id },
    orderBy: { sentAt: "desc" },
    include: { driver: { select: { id: true, name: true, phone: true, vehicleType: true, status: true, trustScore: true } } },
  });
  return { cargo: sanitizeCargo(cargo, false), offers };
}

module.exports = {
  sanitizeCargo,
  listCargo,
  getCargoByCode,
  createCargo,
  cancelCargo,
  getCargoEvents,
  getCargoOffers,
};
