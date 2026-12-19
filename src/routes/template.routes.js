const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const controller = require("../controllers/template.controller");

router.get(
  "/",
  auth,
  role("ADMIN", "FRANCHISE", "RECEPTIONIST", "DOCTOR"),
  controller.getTemplates
);

router.post(
  "/",
  auth,
  role("ADMIN", "FRANCHISE"),
  controller.createTemplate
);

router.put(
  "/:id",
  auth,
  role("ADMIN", "FRANCHISE"),
  controller.updateTemplate
);

router.delete(
  "/:id",
  auth,
  role("ADMIN", "FRANCHISE"),
  controller.deleteTemplate
);

module.exports = router;
