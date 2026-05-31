const asyncHandler = require("../../utils/asyncHandler");
const { success, created } = require("../../utils/response");
const service = require("./cargo.service");

const list = asyncHandler(async (req, res) => {
  const result = await service.listCargo(req.validated.query || {});
  success(res, result, "Cargo loaded");
});

const get = asyncHandler(async (req, res) => {
  const cargo = await service.getCargoByCode(req.validated.params.code, true);
  success(res, { cargo }, "Cargo loaded");
});

const create = asyncHandler(async (req, res) => {
  const result = await service.createCargo(req.validated.body, req.user.id);
  created(res, result, "Cargo created and driver matching executed");
});

const cancel = asyncHandler(async (req, res) => {
  const cargo = await service.cancelCargo(req.validated.params.code, req.validated.body?.reason);
  success(res, { cargo }, "Cargo cancelled");
});

const events = asyncHandler(async (req, res) => {
  const result = await service.getCargoEvents(req.validated.params.code);
  success(res, result, "Cargo events loaded");
});

const offers = asyncHandler(async (req, res) => {
  const result = await service.getCargoOffers(req.validated.params.code);
  success(res, result, "Cargo offers loaded");
});

module.exports = { list, get, create, cancel, events, offers };
