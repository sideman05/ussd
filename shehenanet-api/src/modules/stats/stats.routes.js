const express = require("express");
const { authenticate } = require("../../middleware/auth.middleware");
const controller = require("./stats.controller");

const router = express.Router();

router.use(authenticate);

router.get("/", controller.overview);
router.get("/revenue", controller.revenue);
router.get("/drivers", controller.drivers);
router.get("/cargo", controller.cargo);

module.exports = router;
