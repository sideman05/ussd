const asyncHandler = require("../../utils/asyncHandler");
const { success } = require("../../utils/response");
const service = require("./offer.service");

const list = asyncHandler(async (req, res) => {
  const result = await service.listOffers(req.query || {});
  success(res, result, "Offers loaded");
});

const get = asyncHandler(async (req, res) => {
  const offer = await service.getOffer(req.params.id);
  success(res, { offer }, "Offer loaded");
});

const expire = asyncHandler(async (req, res) => {
  const offer = await service.expireOffer(req.params.id);
  success(res, { offer }, "Offer expired");
});

module.exports = { list, get, expire };
