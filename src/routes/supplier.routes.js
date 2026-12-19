const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const supplierController =
  require(
    "../controllers/supplier.controller"
  );

router.post(
  "/",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER"
  ),
  supplierController.createSupplier
);

router.get(
  "/",
  auth,
  supplierController.getSuppliers
);

router.get(
  "/:id",
  auth,
  supplierController.getSupplierById
);

router.put(
  "/:id",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER"
  ),
  supplierController.updateSupplier
);

router.delete(
  "/:id",
  auth,
  role(
    "ADMIN",
    "FRANCHISE"
  ),
  supplierController.deleteSupplier
);

module.exports = router;