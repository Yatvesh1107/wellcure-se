const router = require("express").Router();

const authController = require(
  "../controllers/auth.controller"
);

const auth = require(
  "../middleware/auth"
);

router.post(
  "/login",
  authController.login
);

router.put(
  "/:id",
  auth,
  authController.resetPassword
);

router.delete(
  "/:id",
  auth,
  authController.deleteUser
);
module.exports = router;