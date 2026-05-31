const express = require("express");
const { webhookLimiter } = require("../../middleware/rateLimit.middleware");
const controller = require("./ussd.controller");

const router = express.Router();

router.get("/webhooks/ussd", webhookLimiter, controller.webhookGet);
router.post("/webhooks/ussd", webhookLimiter, controller.webhook);

module.exports = router;
