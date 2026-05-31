const prisma = require("../../lib/prisma");
const ApiError = require("../../utils/ApiError");

const offerInclude = {
  cargo: { select: { id: true, code: true, pickupArea: true, dropoffArea: true, status: true, weightKg: true, price: true } },
  driver: { select: { id: true, name: true, phone: true, vehicleType: true, status: true, trustScore: true } },
};

async function releaseDriverIfNoPendingOffers(driverId, db = prisma) {
  const pending = await db.offer.count({ where: { driverId, status: "PENDING", expiresAt: { gt: new Date() } } });
  if (pending === 0) {
    await db.driver.updateMany({ where: { id: driverId, status: "OFFERED_JOB" }, data: { status: "AVAILABLE" } });
  }
}

async function refreshCargoAfterOfferExpiry(cargoId, db = prisma) {
  const [accepted, pending] = await Promise.all([
    db.offer.count({ where: { cargoId, status: "ACCEPTED" } }),
    db.offer.count({ where: { cargoId, status: "PENDING", expiresAt: { gt: new Date() } } }),
  ]);

  if (accepted === 0 && pending === 0) {
    await db.cargo.updateMany({ where: { id: cargoId, status: "OFFERED" }, data: { status: "PENDING" } });
  }
}

async function expireOverdueOffers(db = prisma) {
  const expired = await db.offer.findMany({ where: { status: "PENDING", expiresAt: { lte: new Date() } } });
  if (expired.length === 0) return { expired: 0 };

  await db.offer.updateMany({
    where: { id: { in: expired.map((offer) => offer.id) } },
    data: { status: "EXPIRED", respondedAt: new Date() },
  });

  for (const offer of expired) {
    await releaseDriverIfNoPendingOffers(offer.driverId, db);
    await refreshCargoAfterOfferExpiry(offer.cargoId, db);
  }

  return { expired: expired.length };
}

async function listOffers(filters = {}) {
  await expireOverdueOffers();
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.cargoId) where.cargoId = filters.cargoId;
  if (filters.driverId) where.driverId = filters.driverId;

  const offers = await prisma.offer.findMany({ where, orderBy: { sentAt: "desc" }, include: offerInclude });
  return { offers, count: offers.length };
}

async function getOffer(id) {
  await expireOverdueOffers();
  const offer = await prisma.offer.findUnique({ where: { id }, include: offerInclude });
  if (!offer) throw new ApiError(404, "Offer not found");
  return offer;
}

async function expireOffer(id) {
  const offer = await getOffer(id);
  if (offer.status !== "PENDING") return offer;

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.offer.update({ where: { id }, data: { status: "EXPIRED", respondedAt: new Date() }, include: offerInclude });
    await releaseDriverIfNoPendingOffers(saved.driverId, tx);
    await refreshCargoAfterOfferExpiry(saved.cargoId, tx);
    return saved;
  });

  return updated;
}

module.exports = {
  offerInclude,
  releaseDriverIfNoPendingOffers,
  refreshCargoAfterOfferExpiry,
  expireOverdueOffers,
  listOffers,
  getOffer,
  expireOffer,
};
