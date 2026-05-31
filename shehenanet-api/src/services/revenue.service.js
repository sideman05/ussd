const env = require("../config/env");

function calculateRevenue(price, rate = env.PLATFORM_COMMISSION_RATE) {
  const deliveryAmount = Number(price) || 0;
  const commissionAmount = Math.round(deliveryAmount * rate);
  const driverAmount = deliveryAmount - commissionAmount;

  return { deliveryAmount, commissionAmount, driverAmount };
}

async function recordRevenue(db, cargo) {
  const amounts = calculateRevenue(cargo.price);

  return db.revenue.upsert({
    where: { cargoId: cargo.id },
    create: {
      cargoId: cargo.id,
      deliveryAmount: amounts.deliveryAmount,
      commissionAmount: amounts.commissionAmount,
      driverAmount: amounts.driverAmount,
      status: "RECORDED",
    },
    update: {
      deliveryAmount: amounts.deliveryAmount,
      commissionAmount: amounts.commissionAmount,
      driverAmount: amounts.driverAmount,
      status: "RECORDED",
    },
  });
}

module.exports = { calculateRevenue, recordRevenue };
