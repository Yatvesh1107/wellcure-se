const router =
  require("express").Router();

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const inventoryController =
  require(
    "../controllers/inventory.controller"
  );

/*
Category
*/

router.post(
  "/category",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "RECEPTIONIST"
  ),
  inventoryController.createCategory
);

router.get(
  "/categories",
  auth,
  inventoryController.getCategories
);

router.delete(
  "/category/:id",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "RECEPTIONIST"
  ),
  inventoryController.deleteCategory
);

/*
Item
*/

router.post(
  "/item",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "DOCTOR",
    "RECEPTIONIST"
  ),
  inventoryController.createItem
);

router.put(
  "/item/:id",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "DOCTOR",
    "RECEPTIONIST"
  ),
  inventoryController.updateItem
);

router.delete(
  "/item/:id",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "RECEPTIONIST"
  ),
  inventoryController.deleteItem
);

/*
Stock In
*/

router.post(
  "/stock-in",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "RECEPTIONIST"
  ),
  inventoryController.stockIn
);

/*
Stock Out
*/

router.post(
  "/stock-out",
  auth,
  role(
    "ADMIN",
    "FRANCHISE",
    "INVENTORY_MANAGER",
    "RECEPTIONIST"
  ),
  inventoryController.stockOut
);

/*
List Items
*/

router.get(
  "/items",
  auth,
  inventoryController.getItems
);

/*
Low Stock
*/

router.get(
  "/low-stock",
  auth,
  inventoryController.getLowStock
);

/*
Transactions
*/

router.get(
  "/transactions",
  auth,
  inventoryController.getTransactions
);

router.get(
  "/transactions/stock-out",
  auth,
  inventoryController.getStockOutTransactions
);

module.exports = router;
