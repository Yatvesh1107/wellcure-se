const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const controller = require("../controllers/treatment.controller");

router.get(
  "/",
  auth,
  role("ADMIN", "FRANCHISE", "DOCTOR", "TREATMENT_MANAGER", "RECEPTIONIST"),
  controller.getTreatments
);

router.post(
  "/",
  auth,
  role("ADMIN", "FRANCHISE", "DOCTOR", "TREATMENT_MANAGER", "RECEPTIONIST"),
  controller.createTreatment
);

router.get(
  "/:id",
  auth,
  role("ADMIN", "FRANCHISE", "DOCTOR", "TREATMENT_MANAGER", "RECEPTIONIST"),
  controller.getTreatment
);

router.patch(
  "/:id",
  auth,
  role("ADMIN", "FRANCHISE", "TREATMENT_MANAGER", "RECEPTIONIST"),
  controller.updateTreatment
);

router.patch(
  "/:id/sessions/:sessionId",
  auth,
  role("ADMIN", "FRANCHISE", "DOCTOR", "TREATMENT_MANAGER", "RECEPTIONIST"),
  controller.updateSession
);

module.exports = router;
