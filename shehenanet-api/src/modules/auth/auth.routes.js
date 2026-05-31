const express = require("express");
const validate = require("../../middleware/validate.middleware");
const { authenticate, optionalAuth } = require("../../middleware/auth.middleware");
const { authLimiter } = require("../../middleware/rateLimit.middleware");
const controller = require("./auth.controller");
const validation = require("./auth.validation");

const router = express.Router();

router.post("/register", authLimiter, optionalAuth, validate(validation.registerSchema), controller.register);
router.post("/login", authLimiter, validate(validation.loginSchema), controller.login);
router.get("/me", authenticate, controller.me);

module.exports = router;
