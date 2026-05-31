const prisma = require("../../lib/prisma");
const ApiError = require("../../utils/ApiError");
const { normalizePhone, phoneCandidates } = require("../../utils/formatPhone");

function normalizeRoutes(routes) {
  if (Array.isArray(routes)) return routes.map((route) => String(route).trim()).filter(Boolean).join(",");
  return String(routes || "").trim();
}

function driverData(input) {
  const data = { ...input };
  if (data.phone) data.phone = normalizePhone(data.phone);
  if (data.routes !== undefined) data.routes = normalizeRoutes(data.routes);
  if (data.capacityKg !== undefined) data.capacityKg = Number(data.capacityKg);
  if (data.trustScore !== undefined) data.trustScore = Number(data.trustScore);
  return data;
}

async function listDrivers(filters = {}) {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.vehicleType) where.vehicleType = filters.vehicleType;

  const drivers = await prisma.driver.findMany({ where, orderBy: { createdAt: "desc" } });
  return { drivers, count: drivers.length };
}

async function getDriver(id) {
  const driver = await prisma.driver.findUnique({
    where: { id },
    include: {
      offers: { orderBy: { sentAt: "desc" }, take: 10, include: { cargo: { select: { code: true, status: true } } } },
    },
  });
  if (!driver) throw new ApiError(404, "Driver not found");
  return driver;
}

async function createDriver(input) {
  return prisma.driver.create({ data: driverData(input) });
}

async function updateDriver(id, input) {
  await getDriver(id);
  return prisma.driver.update({ where: { id }, data: driverData(input) });
}

async function setAvailability(id, input) {
  const driver = await getDriver(id);
  if (driver.status === "SUSPENDED") throw new ApiError(403, "Suspended drivers cannot change availability");

  const data = { status: input.status };
  if (input.currentArea !== undefined) data.currentArea = input.currentArea;

  return prisma.driver.update({ where: { id }, data });
}

async function verifyDriver(id, isVerified = true) {
  await getDriver(id);
  return prisma.driver.update({ where: { id }, data: { isVerified } });
}

async function deleteDriver(id) {
  await getDriver(id);
  return prisma.driver.update({ where: { id }, data: { status: "SUSPENDED", isVerified: false } });
}

async function findDriverByPhone(phone, db = prisma) {
  const candidates = phoneCandidates(phone);

  for (const candidate of candidates) {
    const driver = await db.driver.findUnique({ where: { phone: candidate } }).catch(() => null);
    if (driver) return driver;
  }

  const last9 = normalizePhone(phone).replace(/\D/g, "").slice(-9);
  if (!last9) return null;

  const drivers = await db.driver.findMany();
  return drivers.find((driver) => driver.phone.replace(/\D/g, "").endsWith(last9)) || null;
}

module.exports = {
  normalizeRoutes,
  listDrivers,
  getDriver,
  createDriver,
  updateDriver,
  setAvailability,
  verifyDriver,
  deleteDriver,
  findDriverByPhone,
};
