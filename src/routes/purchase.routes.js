const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const auth = require("../middleware/auth");
const role = require("../middleware/role");
const purchaseController = require("../controllers/purchase.controller");

const billUploadDir = path.join(__dirname, "../../uploads/inventory-bills");
if (!fs.existsSync(billUploadDir)) {
  fs.mkdirSync(billUploadDir, { recursive: true });
}

const billStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, billUploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const uploadBill = multer({
  storage: billStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF, JPG, PNG, and WEBP bill files are allowed"));
    }
  },
});

router.post(
  "/",
  auth,
  role("SUPER_ADMIN", "ADMIN", "FRANCHISE", "INVENTORY_MANAGER", "RECEPTIONIST", "DOCTOR"),
  uploadBill.single("billFile"),
  purchaseController.createPurchase
);

router.get("/", auth, purchaseController.getPurchases);

router.patch(
  "/:id/payment",
  auth,
  role("SUPER_ADMIN", "ADMIN", "FRANCHISE", "INVENTORY_MANAGER", "RECEPTIONIST", "DOCTOR"),
  purchaseController.updatePurchasePayment
);

router.put(
  "/:id",
  auth,
  role("SUPER_ADMIN", "ADMIN", "FRANCHISE", "INVENTORY_MANAGER", "RECEPTIONIST", "DOCTOR"),
  uploadBill.single("billFile"),
  purchaseController.updatePurchase
);

router.delete(
  "/:id",
  auth,
  role("SUPER_ADMIN", "ADMIN", "FRANCHISE", "INVENTORY_MANAGER", "RECEPTIONIST", "DOCTOR"),
  purchaseController.deletePurchase
);

module.exports = router;
