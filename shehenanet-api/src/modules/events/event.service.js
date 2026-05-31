const prisma = require("../../lib/prisma");

async function createEvent(data, db = prisma) {
  return db.deliveryEvent.create({
    data: {
      cargoId: data.cargoId,
      driverId: data.driverId || null,
      eventType: data.eventType,
      note: data.note || null,
      metadata: data.metadata || undefined,
    },
  });
}

async function listCargoEvents(cargoId, db = prisma) {
  return db.deliveryEvent.findMany({
    where: { cargoId },
    orderBy: { createdAt: "asc" },
    include: { driver: { select: { id: true, name: true, phone: true, vehicleType: true } } },
  });
}

module.exports = { createEvent, listCargoEvents };
