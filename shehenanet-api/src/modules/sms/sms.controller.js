const asyncHandler = require("../../utils/asyncHandler");
const { success } = require("../../utils/response");
const service = require("./sms.service");

const webhook = asyncHandler(async (req, res) => {
  const result = await service.handleIncomingSms(req.body || {});
  success(res, result, "SMS processed");
});

const logs = asyncHandler(async (req, res) => {
  const result = await service.listSmsLogs(req.query || {});
  success(res, result, "SMS logs loaded");
});

module.exports = { webhook, logs };
