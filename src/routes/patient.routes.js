const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const patientController =
  require(
    "../controllers/patient.controller"
  );

router.post(
  "/",
  auth,
  role(
    "RECEPTIONIST",
    "FRANCHISE",
    "ADMIN",
    "DOCTOR"
    
  ),
  patientController.createPatient
);

router.get(
  "/",
  auth,
  patientController.getPatients
);

router.get(
  "/search",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "RECEPTIONIST",
    "DOCTOR",
    "TREATMENT_MANAGER"
  ),
  patientController.searchPatient
  );

  router.patch(
  "/:id",
  auth,
  patientController.updatePatient
  );

  router.delete(
  "/:id",
  auth,
  role("SUPER_ADMIN", "ADMIN"),
  patientController.deletePatient
  );

  module.exports = router;
