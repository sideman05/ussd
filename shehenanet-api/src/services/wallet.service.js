const prisma = require("../lib/prisma");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

async function getDriverWallet(driverId) {
  const driver = await prisma.driver.findUnique({
    where: { id: driverId },
    select: { walletBalance: true },
  });

  if (!driver) throw new ApiError(404, "Driver not found");
  return driver.walletBalance;
}

async function depositToWallet(driverId, amount, description = "Wallet deposit") {
  const parsedAmount = parseInt(amount, 10);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, "Invalid deposit amount");
  }

  const result = await prisma.$transaction(async (tx) => {
    const driver = await tx.driver.findUnique({ where: { id: driverId } });
    if (!driver) throw new ApiError(404, "Driver not found");

    const balanceBefore = driver.walletBalance || 0;
    const balanceAfter = balanceBefore + parsedAmount;

    const updated = await tx.driver.update({
      where: { id: driverId },
      data: { walletBalance: balanceAfter },
      select: { id: true, name: true, phone: true, walletBalance: true },
    });

    await tx.walletTransaction.create({
      data: {
        driverId,
        type: "DEPOSIT",
        amount: parsedAmount,
        description,
        balanceBefore,
        balanceAfter,
      },
    });

    return updated;
  });

  logger.info("Wallet deposit successful", { driverId, amount: parsedAmount, newBalance: result.walletBalance });
  return result;
}

async function withdrawFromWallet(driverId, amount, description = "Withdrawal", cargoCode = null) {
  const parsedAmount = parseInt(amount, 10);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, "Invalid withdrawal amount");
  }

  const result = await prisma.$transaction(async (tx) => {
    const driver = await tx.driver.findUnique({ where: { id: driverId } });
    if (!driver) throw new ApiError(404, "Driver not found");

    const balanceBefore = driver.walletBalance || 0;
    if (balanceBefore < parsedAmount) {
      throw new ApiError(400, "Insufficient wallet balance");
    }

    const balanceAfter = balanceBefore - parsedAmount;

    const updated = await tx.driver.update({
      where: { id: driverId },
      data: { walletBalance: balanceAfter },
      select: { id: true, name: true, phone: true, walletBalance: true },
    });

    await tx.walletTransaction.create({
      data: {
        driverId,
        type: "WITHDRAWAL",
        amount: parsedAmount,
        description,
        cargoCode,
        balanceBefore,
        balanceAfter,
      },
    });

    return updated;
  });

  logger.info("Wallet withdrawal successful", { driverId, amount: parsedAmount, newBalance: result.walletBalance });
  return result;
}

async function deductCargoDeliveryFee(driverId, cargoCode, amount) {
  const parsedAmount = parseInt(amount, 10);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    throw new ApiError(400, "Invalid fee amount");
  }

  const result = await prisma.$transaction(async (tx) => {
    const driver = await tx.driver.findUnique({ where: { id: driverId } });
    if (!driver) throw new ApiError(404, "Driver not found");

    const balanceBefore = driver.walletBalance || 0;
    if (balanceBefore < parsedAmount) {
      throw new ApiError(400, "Insufficient wallet balance to complete delivery");
    }

    const balanceAfter = balanceBefore - parsedAmount;

    const updated = await tx.driver.update({
      where: { id: driverId },
      data: { walletBalance: balanceAfter },
      select: { id: true, name: true, phone: true, walletBalance: true },
    });

    await tx.walletTransaction.create({
      data: {
        driverId,
        type: "CARGO_DELIVERY",
        amount: parsedAmount,
        description: `Cargo delivery fee for ${cargoCode}`,
        cargoCode,
        balanceBefore,
        balanceAfter,
      },
    });

    return updated;
  });

  logger.info("Cargo delivery fee deducted", { driverId, cargoCode, amount: parsedAmount, newBalance: result.walletBalance });
  return result;
}

async function getWalletTransactions(driverId, limit = 20) {
  const transactions = await prisma.walletTransaction.findMany({
    where: { driverId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      type: true,
      amount: true,
      description: true,
      cargoCode: true,
      balanceBefore: true,
      balanceAfter: true,
      createdAt: true,
    },
  });

  return transactions;
}

async function initializeWallet(driverId) {
  try {
    const existingWallet = await prisma.driverWallet.findUnique({
      where: { driverId },
    });

    if (!existingWallet) {
      await prisma.driverWallet.create({
        data: { driverId, balance: 0 },
      });
    }
  } catch (err) {
    logger.warn("Could not initialize wallet", { driverId, error: err.message });
  }
}

module.exports = {
  getDriverWallet,
  depositToWallet,
  withdrawFromWallet,
  deductCargoDeliveryFee,
  getWalletTransactions,
  initializeWallet,
};
