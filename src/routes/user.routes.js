const router = require("express").Router();

const auth = require(
  "../middleware/auth"
);

const role = require(
  "../middleware/role"
);

const userController = require(
  "../controllers/user.controller"
);

/*
SUPER_ADMIN
Create ADMIN
*/


router.get(
  "/doctor-dropdown",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "RECEPTIONIST",
    "INVENTORY_MANAGER",
    "DOCTOR"
  ),
  userController.getDoctorDropdown
);
router.post(
  "/admin",
  auth,
  role("SUPER_ADMIN"),
  userController.createUserWithRole("ADMIN")
);

/*
ADMIN
Create FRANCHISE
*/

router.post(
  "/franchise",
  auth,
  role("ADMIN"),
  userController.createUserWithRole("FRANCHISE")
);

/*
FRANCHISE
Create Staff
*/

router.post(
  "/doctor",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.createUserWithRole("DOCTOR")
);

router.post(
  "/inventory-manager",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.createUserWithRole("INVENTORY_MANAGER")
);

router.post(
  "/receptionist",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.createUserWithRole("RECEPTIONIST")
);

router.post(
  "/treatment-manager",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.createUserWithRole("TREATMENT_MANAGER")
);

/*
List Users
*/

router.get(
  "/admin",
  auth,
  userController.getAdmins
);

router.get(
  "/",
  auth,
  userController.getUsers
);

router.put(
  "/branding",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.updateHospitalBranding
);

router.get(
  "/branding",
  auth,
  role("FRANCHISE", "RECEPTIONIST", "INVENTORY_MANAGER", "ADMIN", "DOCTOR"),
  userController.getBranding
);

router.get(
  "/stats",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.getFranchiseStats
);

router.get(
  "/admin-stats",
  auth,
  role("ADMIN", "SUPER_ADMIN"),
  userController.getAdminStats
);

router.get(
  "/system-overview",
  auth,
  role("ADMIN", "SUPER_ADMIN"),
  userController.getAdminSystemOverview
);

router.get(
  "/revenue-analytics",
  auth,
  role("ADMIN", "FRANCHISE"),
  userController.getRevenueAnalytics
);

router.get(
  "/doctors",
  auth,
  userController.getDoctors
);

router.get(
  "/receptionists",
  auth,
  userController.getReceptionists
);

router.get(
  "/inventory-managers",
  auth,
  userController.getInventoryManagers
);

router.get(
  "/franchises",
  auth,
  role("ADMIN", "SUPER_ADMIN"),
  userController.getFranchises
);

router.patch(
  "/signature",
  auth,
  userController.updateSignature
);

router.patch(
  "/:id",
  auth,
  role("ADMIN", "SUPER_ADMIN", "FRANCHISE"),
  userController.updateUser
);

module.exports = router;
