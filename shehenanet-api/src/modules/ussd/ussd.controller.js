const asyncHandler = require("../../utils/asyncHandler");
const service = require("./ussd.service");

const webhook = asyncHandler(async (req, res) => {
  const response = await service.handleUssd(req.body || {});
  res.type("text/plain").send(response);
});

const webhookGet = asyncHandler(async (req, res) => {
  const response = await service.handleUssd(req.query || {});
  res.type("text/plain").send(response);
});

module.exports = { webhook, webhookGet };
