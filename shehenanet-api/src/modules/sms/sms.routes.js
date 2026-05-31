const express = require("express");
const { authenticate } = require("../../middleware/auth.middleware");
const { webhookLimiter } = require("../../middleware/rateLimit.middleware");
const controller = require("./sms.controller");

const router = express.Router();

router.post("/webhooks/sms", webhookLimiter, controller.webhook);
router.get("/sms/logs", authenticate, controller.logs);

module.exports = router;
