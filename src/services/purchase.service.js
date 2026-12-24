const Purchase = require("../models/Purchase");
const PurchaseItem = require("../models/PurchaseItem");
const InventoryItem = require("../models/InventoryItem");
const StockTransaction = require("../models/StockTransaction");
const { addBatchToItem, reverseBatchFromItem } = require("../utils/batchHelpers");

const generatePurchaseNo = async () => {
  const lastPurchase = await Purchase.findOne().sort({ createdAt: -1 });
  if (!lastPurchase || !lastPurchase.purchaseNo) {
    return "PUR000001";
  }
  const num = parseInt(lastPurchase.purchaseNo.replace("PUR", ""), 10) || 0;
  return `PUR${String(num + 1).padStart(6, "0")}`;
};

const createPurchase = async (currentUser, data) => {
  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new Error("Please add at least one medicine to the purchase bill.");
  }

  const purchaseNo = await generatePurchaseNo();
  let totalAmount = 0;

  const purchase = await Purchase.create({
    purchaseNo,
    supplierId: data.supplierId || undefined,
    supplierName: (data.supplierName || "").trim(),
    invoiceNo: (data.invoiceNo || "").trim(),
    advanceAmount: Number(data.advanceAmount) || 0,
    paymentStatus: data.paymentStatus || "PENDING",
    paymentDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
    billFile: data.billFile || "",
    billFileName: data.billFileName || "",
    remarks: (data.remarks || "").trim(),
    franchiseId: currentUser.franchiseId || currentUser._id,
    createdBy: currentUser._id,
  });

  for (const item of data.items) {
    const inventoryItem = await InventoryItem.findById(item.itemId);
    if (!inventoryItem) {
      throw new Error("Inventory Item Not Found");
    }

    const qty = Number(item.quantity);
    const price = Number(item.purchasePrice ?? inventoryItem.purchasePrice ?? 0);
    if (!qty || qty <= 0) {
      throw new Error(`Invalid quantity for ${inventoryItem.itemName}`);
    }

    const lineTotal = qty * price;
    totalAmount += lineTotal;

    const expiryDate = item.expiryDate ? new Date(item.expiryDate) : null;
    const validExpiry =
      expiryDate && !Number.isNaN(expiryDate.getTime()) ? expiryDate : null;

    await PurchaseItem.create({
      purchaseId: purchase._id,
      itemId: item.itemId,
      quantity: qty,
      purchasePrice: price,
      totalAmount: lineTotal,
      expiryDate: validExpiry,
    });

    const previousStock = inventoryItem.currentStock;
    addBatchToItem(inventoryItem, {
      quantity: qty,
      expiryDate: validExpiry,
      purchasePrice: price,
      purchaseNo,
    });
    const afterStock = inventoryItem.currentStock;
    await inventoryItem.save();

    await StockTransaction.create({
      itemId: inventoryItem._id,
      type: "PURCHASE",
      quantity: qty,
      previousStock,
      afterStock,
      remarks: data.invoiceNo
        ? `Purchase ${purchaseNo} (Bill ${data.invoiceNo})`
        : `Purchase ${purchaseNo}`,
      franchiseId: inventoryItem.franchiseId,
      createdBy: currentUser._id,
    });
  }

  purchase.totalAmount = totalAmount;
  await purchase.save();
  return purchase;
};

const getPurchases = async (currentUser, query = {}) => {
  const isNetworkRole = ["ADMIN", "SUPER_ADMIN"].includes(currentUser.role);
  const filter = {};
  if (!isNetworkRole) {
    filter.franchiseId = currentUser.franchiseId || currentUser._id;
  }
  if (query.paymentStatus && query.paymentStatus !== "ALL") {
    filter.paymentStatus = query.paymentStatus;
  }

  const purchases = await Purchase.find(filter)
    .populate("supplierId", "name phone")
    .populate("franchiseId", "fullName")
    .sort({ createdAt: -1 })
    .lean();

  const purchaseIds = purchases.map((p) => p._id);
  const allItems = await PurchaseItem.find({
    purchaseId: { $in: purchaseIds },
  })
    .populate("itemId", "itemName companyName unit")
    .lean();

  const itemsByPurchase = {};
  for (const pi of allItems) {
    const key = String(pi.purchaseId);
    (itemsByPurchase[key] ||= []).push(pi);
  }

  let enriched = purchases.map((p) => ({
    ...p,
    supplierName: p.supplierName || p.supplierId?.name || "",
    items: itemsByPurchase[String(p._id)] || [],
  }));

  if (query.search && query.search.trim()) {
    const q = query.search.trim().toLowerCase();
    enriched = enriched.filter(
      (p) =>
        p.purchaseNo?.toLowerCase().includes(q) ||
        p.invoiceNo?.toLowerCase().includes(q) ||
        p.supplierName?.toLowerCase().includes(q) ||
        p.items.some((it) =>
          it.itemId?.itemName?.toLowerCase().includes(q)
        )
    );
  }

  return enriched;
};

const updatePurchasePayment = async (currentUser, id, data) => {
  const purchase = await Purchase.findById(id);
  if (!purchase) throw new Error("Purchase bill not found");
  const isNetworkRole = ["ADMIN", "SUPER_ADMIN"].includes(currentUser.role);
  if (
    !isNetworkRole &&
    String(purchase.franchiseId) !==
      String(currentUser.franchiseId || currentUser._id)
  ) {
    throw new Error("Unauthorized to update this purchase bill");
  }

  if (data.paymentStatus) purchase.paymentStatus = data.paymentStatus;
  if (data.advanceAmount != null) {
    purchase.advanceAmount = Number(data.advanceAmount);
  }
  if (data.paymentDate) purchase.paymentDate = new Date(data.paymentDate);
  await purchase.save();
  return purchase;
};

const assertPurchaseAccess = (currentUser, purchase) => {
  const isNetworkRole = ["ADMIN", "SUPER_ADMIN"].includes(currentUser.role);
  if (
    !isNetworkRole &&
    String(purchase.franchiseId) !==
      String(currentUser.franchiseId || currentUser._id)
  ) {
    throw new Error("Unauthorized to modify this purchase bill");
  }
};

const updatePurchase = async (currentUser, id, data) => {
  const purchase = await Purchase.findById(id);
  if (!purchase) throw new Error("Purchase bill not found");
  assertPurchaseAccess(currentUser, purchase);

  if (data.supplierName !== undefined) purchase.supplierName = String(data.supplierName || "").trim();
  if (data.invoiceNo !== undefined) purchase.invoiceNo = String(data.invoiceNo || "").trim();
  if (data.paymentStatus) purchase.paymentStatus = data.paymentStatus;
  if (data.advanceAmount !== undefined && data.advanceAmount !== "") {
    purchase.advanceAmount = Number(data.advanceAmount) || 0;
  }
  if (data.paymentDate) purchase.paymentDate = new Date(data.paymentDate);
  if (data.remarks !== undefined) purchase.remarks = String(data.remarks || "").trim();
  if (data.billFile) {
    purchase.billFile = data.billFile;
    purchase.billFileName = data.billFileName || "";
  }

  if (Array.isArray(data.items) && data.items.length > 0) {
    const oldItems = await PurchaseItem.find({ purchaseId: purchase._id });

    // Validate & reverse old stock first
    const loadedOld = [];
    for (const oldLine of oldItems) {
      const inv = await InventoryItem.findById(oldLine.itemId);
      if (inv) {
        reverseBatchFromItem(inv, {
          quantity: oldLine.quantity,
          expiryDate: oldLine.expiryDate,
        });
        loadedOld.push({ inv, oldLine });
      }
    }
    for (const { inv } of loadedOld) {
      await inv.save();
    }
    await PurchaseItem.deleteMany({ purchaseId: purchase._id });

    // Apply updated items
    let totalAmount = 0;
    for (const item of data.items) {
      const inventoryItem = await InventoryItem.findById(item.itemId);
      if (!inventoryItem) throw new Error("Inventory Item Not Found");

      const qty = Number(item.quantity);
      const price = Number(item.purchasePrice ?? inventoryItem.purchasePrice ?? 0);
      if (!qty || qty <= 0) {
        throw new Error(`Invalid quantity for ${inventoryItem.itemName}`);
      }

      const lineTotal = qty * price;
      totalAmount += lineTotal;

      const expiryDate = item.expiryDate ? new Date(item.expiryDate) : null;
      const validExpiry =
        expiryDate && !Number.isNaN(expiryDate.getTime()) ? expiryDate : null;

      await PurchaseItem.create({
        purchaseId: purchase._id,
        itemId: item.itemId,
        quantity: qty,
        purchasePrice: price,
        totalAmount: lineTotal,
        expiryDate: validExpiry,
      });

      const previousStock = inventoryItem.currentStock;
      addBatchToItem(inventoryItem, {
        quantity: qty,
        expiryDate: validExpiry,
        purchasePrice: price,
        purchaseNo: purchase.purchaseNo,
      });
      await inventoryItem.save();

      await StockTransaction.create({
        itemId: inventoryItem._id,
        type: "PURCHASE",
        quantity: qty,
        previousStock,
        afterStock: inventoryItem.currentStock,
        remarks: `Updated ${purchase.purchaseNo}`,
        franchiseId: inventoryItem.franchiseId,
        createdBy: currentUser._id,
      });
    }

    purchase.totalAmount = totalAmount;
  }

  await purchase.save();
  return purchase;
};

const deletePurchase = async (currentUser, id) => {
  const purchase = await Purchase.findById(id);
  if (!purchase) throw new Error("Purchase bill not found");
  assertPurchaseAccess(currentUser, purchase);

  const oldItems = await PurchaseItem.find({ purchaseId: purchase._id });
  const reversed = [];

  for (const oldLine of oldItems) {
    const inv = await InventoryItem.findById(oldLine.itemId);
    if (inv) {
      const previousStock = inv.currentStock;
      reverseBatchFromItem(inv, {
        quantity: oldLine.quantity,
        expiryDate: oldLine.expiryDate,
      });
      reversed.push({ inv, oldLine, previousStock });
    }
  }

  for (const { inv, oldLine, previousStock } of reversed) {
    await inv.save();
    await StockTransaction.create({
      itemId: inv._id,
      type: "STOCK_OUT",
      quantity: oldLine.quantity,
      previousStock,
      afterStock: inv.currentStock,
      remarks: `Deleted purchase ${purchase.purchaseNo}`,
      franchiseId: inv.franchiseId,
      createdBy: currentUser._id,
    });
  }

  await PurchaseItem.deleteMany({ purchaseId: purchase._id });
  await Purchase.deleteOne({ _id: purchase._id });

  return { deletedId: purchase._id, purchaseNo: purchase.purchaseNo };
};

module.exports = {
  createPurchase,
  getPurchases,
  updatePurchasePayment,
  updatePurchase,
  deletePurchase,
};
