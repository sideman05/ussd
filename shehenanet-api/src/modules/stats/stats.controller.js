const asyncHandler = require("../../utils/asyncHandler");
const { success } = require("../../utils/response");
const service = require("./stats.service");

const overview = asyncHandler(async (_req, res) => {
  success(res, await service.getOverviewStats(), "Stats loaded");
});

const revenue = asyncHandler(async (_req, res) => {
  success(res, await service.getRevenueStats(), "Revenue stats loaded");
});

const drivers = asyncHandler(async (_req, res) => {
  success(res, await service.getDriverStats(), "Driver stats loaded");
});

const cargo = asyncHandler(async (_req, res) => {
  success(res, await service.getCargoStats(), "Cargo stats loaded");
});

module.exports = { overview, revenue, drivers, cargo };
