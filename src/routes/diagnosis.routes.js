const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const diagnosisController =
  require(
    "../controllers/diagnosis.controller"
  );

router.post(
  "/",
  auth,
  role("ADMIN", "DOCTOR"),
  diagnosisController.createDiagnosis
);

router.get(
  "/upcoming-followups",
  auth,
  role(
    "SUPER_ADMIN",
    "ADMIN",
    "FRANCHISE",
    "RECEPTIONIST",
    "DOCTOR",
    "TREATMENT_MANAGER"
  ),
  diagnosisController.getUpcomingFollowups
);

router.get(
  "/patient/:patientId",
  auth,
  diagnosisController.getDiagnosis
);

module.exports = router;