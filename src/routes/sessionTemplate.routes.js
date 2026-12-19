const express = require("express");
const router = express.Router();
const sessionTemplateController = require("../controllers/sessionTemplate.controller");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

router.use(auth);

router
  .route("/")
  .get(role("ADMIN", "FRANCHISE", "DOCTOR", "RECEPTIONIST"), sessionTemplateController.getTemplates)
  .post(
    role("ADMIN", "FRANCHISE",  "RECEPTIONIST"),
    sessionTemplateController.createTemplate
  );

router
  .route("/:id")
  .put(
    role("ADMIN", "FRANCHISE" , "RECEPTIONIST"),
    sessionTemplateController.updateTemplate
  )
  .delete(
    role("ADMIN", "FRANCHISE", "RECEPTIONIST"),
    sessionTemplateController.deleteTemplate
  );

module.exports = router;
