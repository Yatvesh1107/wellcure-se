const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const medicineSaleController =
  require(
    "../controllers/medicineSale.controller"
  );

router.post(
  "/",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "RECEPTIONIST",
    "DOCTOR",
    "INVENTORY_MANAGER",
    "TREATMENT_MANAGER"
  ),
  medicineSaleController.createSale
);

router.get(
  "/",
  auth,
  medicineSaleController.getSales
);

router.get(
  "/pending-prescriptions",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "RECEPTIONIST",
    "INVENTORY_MANAGER"
  ),
  medicineSaleController.getPendingPrescriptions
);

module.exports = router;
