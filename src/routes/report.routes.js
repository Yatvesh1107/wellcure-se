const router = require("express").Router();
const reportController = require("../controllers/report.controller");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const REPORT_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "FRANCHISE",
  "RECEPTIONIST",
  "DOCTOR",
  "TREATMENT_MANAGER",
];

router.post("/", auth, role(...REPORT_ROLES), reportController.uploadReport);
router.get("/patient/:patientId", auth, role(...REPORT_ROLES), reportController.getReports);
router.delete("/:id", auth, role(...REPORT_ROLES), reportController.deleteReport);

module.exports = router;
