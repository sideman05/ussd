const asyncHandler = require("../../utils/asyncHandler");
const { success, created } = require("../../utils/response");
const service = require("./driver.service");

const list = asyncHandler(async (req, res) => {
  const result = await service.listDrivers(req.validated.query || {});
  success(res, result, "Drivers loaded");
});

const get = asyncHandler(async (req, res) => {
  const driver = await service.getDriver(req.validated.params.id);
  success(res, { driver }, "Driver loaded");
});

const create = asyncHandler(async (req, res) => {
  const driver = await service.createDriver(req.validated.body);
  created(res, { driver }, "Driver created");
});

const update = asyncHandler(async (req, res) => {
  const driver = await service.updateDriver(req.validated.params.id, req.validated.body);
  success(res, { driver }, "Driver updated");
});

const setAvailability = asyncHandler(async (req, res) => {
  const driver = await service.setAvailability(req.validated.params.id, req.validated.body);
  success(res, { driver }, "Driver availability updated");
});

const verify = asyncHandler(async (req, res) => {
  const driver = await service.verifyDriver(req.validated.params.id, req.validated.body.isVerified);
  success(res, { driver }, "Driver verification updated");
});

const remove = asyncHandler(async (req, res) => {
  const driver = await service.deleteDriver(req.validated.params.id);
  success(res, { driver }, "Driver suspended");
});

module.exports = { list, get, create, update, setAvailability, verify, remove };
