const express = require("express");
const validate = require("../../middleware/validate.middleware");
const { authenticate, authorize } = require("../../middleware/auth.middleware");
const controller = require("./driver.controller");
const validation = require("./driver.validation");

const router = express.Router();

router.use(authenticate);

router.get("/", validate(validation.listDriversSchema), controller.list);
router.get("/:id", validate(validation.getDriverSchema), controller.get);
router.post("/", authorize("ADMIN", "OPERATOR"), validate(validation.createDriverSchema), controller.create);
router.patch("/:id", authorize("ADMIN", "OPERATOR"), validate(validation.updateDriverSchema), controller.update);
router.patch("/:id/availability", authorize("ADMIN", "OPERATOR"), validate(validation.availabilitySchema), controller.setAvailability);
router.patch("/:id/verify", authorize("ADMIN"), validate(validation.verifySchema), controller.verify);
router.delete("/:id", authorize("ADMIN"), validate(validation.getDriverSchema), controller.remove);

module.exports = router;
