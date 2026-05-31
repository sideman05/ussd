const express = require("express");
const validate = require("../../middleware/validate.middleware");
const { authenticate, authorize } = require("../../middleware/auth.middleware");
const controller = require("./cargo.controller");
const validation = require("./cargo.validation");

const router = express.Router();

router.use(authenticate);

router.get("/", validate(validation.listCargoSchema), controller.list);
router.get("/:code", validate(validation.codeSchema), controller.get);
router.post("/", authorize("ADMIN", "OPERATOR"), validate(validation.createCargoSchema), controller.create);
router.patch("/:code/cancel", authorize("ADMIN", "OPERATOR"), validate(validation.cancelSchema), controller.cancel);
router.get("/:code/events", validate(validation.codeSchema), controller.events);
router.get("/:code/offers", validate(validation.codeSchema), controller.offers);

module.exports = router;
