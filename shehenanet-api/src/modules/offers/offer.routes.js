const express = require("express");
const { authenticate, authorize } = require("../../middleware/auth.middleware");
const controller = require("./offer.controller");

const router = express.Router();

router.use(authenticate);

router.get("/", controller.list);
router.get("/:id", controller.get);
router.post("/:id/expire", authorize("ADMIN", "OPERATOR"), controller.expire);

module.exports = router;
