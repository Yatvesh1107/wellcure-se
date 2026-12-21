const router =
  require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const auth =
  require("../middleware/auth");

const role =
  require("../middleware/role");

const inventoryController =
  require(
    "../controllers/inventory.controller"
  );

const billUploadDir = path.join(__dirname, "../../uploads/inventory-bills");
if (!fs.existsSync(billUploadDir)) {
  fs.mkdirSync(billUploadDir, { recursive: true });
}

const billStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, billUploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const uploadBill = multer({
  storage: billStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, JPG, PNG, and WEBP bill files are allowed"));
    }
  },
});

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
    "DOCTOR",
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
  uploadBill.single("billFile"),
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
  uploadBill.single("billFile"),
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
