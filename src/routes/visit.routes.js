const router = require("express").Router();
const auth = require("../middleware/auth");
const role = require("../middleware/role");
const visitController = require("../controllers/visit.controller");

router.post("/", auth, role("ADMIN", "FRANCHISE", "RECEPTIONIST", "DOCTOR"), visitController.createVisit);
router.get("/today", auth, visitController.getTodayQueue);
router.patch("/:id", auth, visitController.updateVisit);

module.exports = router;
