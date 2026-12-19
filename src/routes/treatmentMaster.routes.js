const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const controller = require("../controllers/treatmentMaster.controller");

router.get("/", auth, controller.getTreatmentMasters);
router.post("/", auth, role("FRANCHISE", "ADMIN"), controller.createTreatmentMaster);
router.patch("/:id", auth, role("FRANCHISE", "ADMIN"), controller.updateTreatmentMaster);
router.delete("/:id", auth, role("FRANCHISE", "ADMIN"), controller.deleteTreatmentMaster);

module.exports = router;
