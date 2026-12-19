const Purchase = require("../models/Purchase");
const PurchaseItem = require("../models/PurchaseItem");
const InventoryItem = require("../models/InventoryItem");
const StockTransaction = require("../models/StockTransaction");

const generatePurchaseNo = async () => {
  const lastPurchase = await Purchase.findOne()
    .sort({ createdAt: -1 });

  if (!lastPurchase) {
    return "PUR000001";
  }

  const num = parseInt(
    lastPurchase.purchaseNo.replace(
      "PUR",
      ""
    )
  );

  return `PUR${String(
    num + 1
  ).padStart(6, "0")}`;
};

const createPurchase = async (
  currentUser,
  data
) => {

  const purchaseNo =
    await generatePurchaseNo();

  let totalAmount = 0;

  const purchase =
    await Purchase.create({
      purchaseNo,
      supplierId:
        data.supplierId,
      invoiceNo:
        data.invoiceNo,

      franchiseId:
        currentUser.franchiseId ||
        currentUser._id,

      createdBy:
        currentUser._id,
    });

  for (const item of data.items) {

    const inventoryItem =
      await InventoryItem.findById(
        item.itemId
      );

    if (!inventoryItem) {
      throw new Error(
        "Inventory Item Not Found"
      );
    }

    const lineTotal =
      item.quantity *
      item.purchasePrice;

    totalAmount += lineTotal;

    await PurchaseItem.create({
      purchaseId:
        purchase._id,

      itemId:
        item.itemId,

      quantity:
        item.quantity,

      purchasePrice:
        item.purchasePrice,

      totalAmount:
        lineTotal,
    });

    inventoryItem.currentStock +=
      Number(item.quantity);

    inventoryItem.purchasePrice =
      item.purchasePrice;

    await inventoryItem.save();

    await StockTransaction.create({
      itemId:
        inventoryItem._id,

      type:
        "PURCHASE",

      quantity:
        item.quantity,

      remarks:
        `Purchase ${purchaseNo}`,

      franchiseId:
        inventoryItem.franchiseId,

      createdBy:
        currentUser._id,
    });

  }

  purchase.totalAmount =
    totalAmount;

  await purchase.save();

  return purchase;

};

const getPurchases = async (
  currentUser
) => {

  const franchiseId =
    currentUser.role ===
    "FRANCHISE"
      ? currentUser._id
      : currentUser.franchiseId;

  return await Purchase.find({
    franchiseId
  })
    .populate(
      "supplierId",
      "supplierName mobile"
    )
    .sort({
      createdAt: -1
    });

};

module.exports = {
  createPurchase,
  getPurchases
};