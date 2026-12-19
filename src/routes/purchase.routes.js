const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const purchaseController =
  require(
    "../controllers/purchase.controller"
  );

router.post(
  "/",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER"
  ),
  purchaseController.createPurchase
);

router.get(
  "/",
  auth,
  purchaseController.getPurchases
);

module.exports = router;