const prisma = require("../../lib/prisma");
const { expireOverdueOffers } = require("../offers/offer.service");

function tally(groups, field) {
  return groups.reduce((acc, group) => {
    acc[group[field]] = group._count._all;
    return acc;
  }, {});
}

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

async function getOverviewStats() {
  await expireOverdueOffers();
  const { start, end } = todayRange();

  const [totalCargo, activeCargo, availableDrivers, completedDeliveries, revenueToday, cargoByStatus, driversByStatus, offersByStatus] = await Promise.all([
    prisma.cargo.count(),
    prisma.cargo.count({ where: { status: { in: ["PENDING", "OFFERED", "ASSIGNED", "PICKED_UP"] } } }),
    prisma.driver.count({ where: { status: "AVAILABLE" } }),
    prisma.cargo.count({ where: { status: "DELIVERED" } }),
    prisma.revenue.aggregate({ where: { createdAt: { gte: start, lt: end } }, _sum: { deliveryAmount: true, commissionAmount: true, driverAmount: true } }),
    prisma.cargo.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.driver.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.offer.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return {
    totalCargo,
    activeCargo,
    availableDrivers,
    completedDeliveries,
    revenueToday: revenueToday._sum.deliveryAmount || 0,
    commissionToday: revenueToday._sum.commissionAmount || 0,
    driverPayoutToday: revenueToday._sum.driverAmount || 0,
    emptyReturnTripsReduced: Math.round(completedDeliveries * 0.11),
    cargoByStatus: tally(cargoByStatus, "status"),
    driversByStatus: tally(driversByStatus, "status"),
    offersByStatus: tally(offersByStatus, "status"),
  };
}

async function getRevenueStats() {
  const [totals, recent] = await Promise.all([
    prisma.revenue.aggregate({ _sum: { deliveryAmount: true, commissionAmount: true, driverAmount: true }, _count: { _all: true } }),
    prisma.revenue.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { cargo: { select: { code: true, pickupArea: true, dropoffArea: true, status: true } } },
    }),
  ]);

  return {
    totals: {
      deliveries: totals._count._all,
      deliveryAmount: totals._sum.deliveryAmount || 0,
      commissionAmount: totals._sum.commissionAmount || 0,
      driverAmount: totals._sum.driverAmount || 0,
    },
    recent,
  };
}

async function getDriverStats() {
  const [byStatus, byVehicle, topDrivers, avgTrust] = await Promise.all([
    prisma.driver.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.driver.groupBy({ by: ["vehicleType"], _count: { _all: true } }),
    prisma.driver.findMany({
      orderBy: [{ completedJobs: "desc" }, { trustScore: "desc" }],
      take: 10,
      select: { id: true, name: true, phone: true, vehicleType: true, currentArea: true, status: true, trustScore: true, completedJobs: true, cancelledJobs: true, isVerified: true },
    }),
    prisma.driver.aggregate({ _avg: { trustScore: true, completedJobs: true, cancelledJobs: true } }),
  ]);

  return {
    byStatus: tally(byStatus, "status"),
    byVehicle: tally(byVehicle, "vehicleType"),
    topDrivers,
    averages: {
      trustScore: Math.round((avgTrust._avg.trustScore || 0) * 100) / 100,
      completedJobs: Math.round((avgTrust._avg.completedJobs || 0) * 100) / 100,
      cancelledJobs: Math.round((avgTrust._avg.cancelledJobs || 0) * 100) / 100,
    },
  };
}

async function getCargoStats() {
  const [byStatus, byVehicle, active, recentCompleted] = await Promise.all([
    prisma.cargo.groupBy({ by: ["status"], _count: { _all: true }, _sum: { price: true, commission: true, driverEarning: true } }),
    prisma.cargo.groupBy({ by: ["requiredVehicle"], _count: { _all: true } }),
    prisma.cargo.findMany({ where: { status: { in: ["PENDING", "OFFERED", "ASSIGNED", "PICKED_UP"] } }, orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.cargo.findMany({ where: { status: "DELIVERED" }, orderBy: { updatedAt: "desc" }, take: 20 }),
  ]);

  return {
    byStatus,
    byVehicle: tally(byVehicle, "requiredVehicle"),
    active,
    recentCompleted,
  };
}

module.exports = { getOverviewStats, getRevenueStats, getDriverStats, getCargoStats };
