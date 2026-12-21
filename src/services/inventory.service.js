const InventoryItem = require(
  "../models/InventoryItem"
);

const StockTransaction = require(
  "../models/StockTransaction"
);

const InventoryCategory = require(
  "../models/InventoryCategory"
);

const {
  getPagination,
  buildPagination,
  escapeRegex,
} = require("../utils/pagination");
const { addBatchToItem, deductStockFEFO } = require("../utils/batchHelpers");

const getFranchiseId = (currentUser) =>
  currentUser.role === "FRANCHISE"
    ? currentUser._id
    : currentUser.franchiseId;

/*
Create Category
*/

const createCategory = async (
  currentUser,
  data
) => {

  return await InventoryCategory.create({
    ...data,

    franchiseId:
      currentUser.franchiseId ||
      currentUser._id,

    createdBy:
      currentUser._id,
  });

};

let legacyItemCodeIndexChecked = false;

const ensureLegacyItemCodeIndexDropped = async () => {
  if (legacyItemCodeIndexChecked) return;
  legacyItemCodeIndexChecked = true;
  try {
    await InventoryItem.collection.dropIndex("itemCode_1");
  } catch {
    // Index may already be absent or collection may not exist yet
  }
};

const toNumberOrDefault = (val, fallback = 0) => {
  if (val === undefined || val === null || val === "") return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

const toDateOrNull = (val) => {
  if (val === undefined || val === null || val === "") return null;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/**
 * Normalize multipart/JSON item payloads into InventoryItem fields.
 */
const buildItemPayload = (data, file) => {
  const payload = { ...data };
  delete payload.itemCode;

  if ("mrp" in payload) payload.mrp = toNumberOrDefault(payload.mrp, 0);
  if ("purchasePrice" in payload) payload.purchasePrice = toNumberOrDefault(payload.purchasePrice, 0);
  if ("sellingPrice" in payload) payload.sellingPrice = toNumberOrDefault(payload.sellingPrice, 0);
  if ("currentStock" in payload) payload.currentStock = toNumberOrDefault(payload.currentStock, 0);
  if ("minimumStock" in payload) payload.minimumStock = toNumberOrDefault(payload.minimumStock, 0);
  if ("advanceAmount" in payload) payload.advanceAmount = toNumberOrDefault(payload.advanceAmount, 0);

  if ("stockInDate" in payload) payload.stockInDate = toDateOrNull(payload.stockInDate);
  if ("expiryDate" in payload) payload.expiryDate = toDateOrNull(payload.expiryDate);
  if ("paymentDate" in payload) payload.paymentDate = toDateOrNull(payload.paymentDate);

  if (payload.categoryId === "") delete payload.categoryId;
  if (payload.paymentStatus && !["PAID", "PENDING"].includes(payload.paymentStatus)) {
    payload.paymentStatus = "PENDING";
  }

  if (file) {
    payload.billFile = `/uploads/inventory-bills/${file.filename}`;
    payload.billFileName = file.originalname;
  }

  return payload;
};

/*
Create Item
*/

const createItem = async (
  currentUser,
  data,
  file = null
) => {
  await ensureLegacyItemCodeIndexDropped();

  const franchiseId =
    currentUser.franchiseId ||
    currentUser._id;

  const payload = buildItemPayload(data, file);

  const item =
    await InventoryItem.create({
      ...payload,

      franchiseId,

      createdBy:
        currentUser._id,
    });

  return item;

};

/*
Stock In
*/

const stockIn = async (
  currentUser,
  data
) => {

  const item =
    await InventoryItem.findOne({
      _id: data.itemId,
      franchiseId: getFranchiseId(currentUser),
    });

  if (!item) {
    throw new Error(
      "Item Not Found"
    );
  }

  const previousStock = item.currentStock;
  const quantity = Number(data.quantity);

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  addBatchToItem(item, {
    quantity,
    expiryDate: data.expiryDate || null,
    purchasePrice: Number(data.purchasePrice) || 0,
    purchaseNo: "STOCK_IN",
  });
  const afterStock = item.currentStock;

  await item.save();

  await StockTransaction.create({
    itemId: item._id,
    type: "STOCK_IN",
    quantity,
    previousStock,
    afterStock,
    remarks: data.remarks,
    franchiseId: item.franchiseId,
    createdBy: currentUser._id,
  });

  return item;

};

/*
Stock Out
*/

const stockOut = async (
  currentUser,
  data
) => {

  const item =
    await InventoryItem.findOne({
      _id: data.itemId,
      franchiseId: getFranchiseId(currentUser),
    });

  if (!item) {
    throw new Error(
      "Item Not Found"
    );
  }

  const quantity = Number(data.quantity);

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  if (item.currentStock < quantity) {
    throw new Error(
      "Insufficient Stock"
    );
  }

  const previousStock = item.currentStock;
  deductStockFEFO(item, quantity);
  const afterStock = item.currentStock;

  await item.save();

  await StockTransaction.create({
    itemId: item._id,
    type: "STOCK_OUT",
    quantity,
    previousStock,
    afterStock,
    remarks: data.remarks,
    franchiseId: item.franchiseId,
    createdBy: currentUser._id,
  });

  return item;

};

/*
Get Items
*/

const getItems = async (currentUser, query = {}) => {
  const isNetworkRole = ["ADMIN", "SUPER_ADMIN"].includes(currentUser.role);
  const franchiseId = getFranchiseId(currentUser);
  const filter = isNetworkRole
    ? (query.franchiseId ? { franchiseId: query.franchiseId } : {})
    : { franchiseId };
  const search = query.search?.trim();

  if (query.active === "true") {
    filter.isActive = true;
  }

  if (query.paymentStatus && ["PAID", "PENDING"].includes(query.paymentStatus)) {
    filter.paymentStatus = query.paymentStatus;
  }

  if (query.excludeExpired === "true") {
    filter.$or = [
      { expiryDate: null },
      { expiryDate: { $gt: new Date() } }
    ];
  } else if (query.expiredOnly === "true") {
    filter.expiryDate = { $lte: new Date() };
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    const searchOr = [
      { itemName: regex },
      { companyName: regex },
      { supplierName: regex },
      { unit: regex },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const pagination = getPagination(query);
  let itemQuery = InventoryItem.find(filter)
    .populate(
      "categoryId",
      "name"
    )
    .populate("franchiseId", "fullName")
    .sort({
      createdAt: -1,
    });

  if (!pagination.requested) {
    return { data: await itemQuery };
  }

  const [data, total] = await Promise.all([
    itemQuery.skip(pagination.skip).limit(pagination.limit),
    InventoryItem.countDocuments(filter),
  ]);

  return {
    data,
    pagination: buildPagination(
      total,
      pagination.page,
      pagination.limit
    ),
  };
};

const deleteCategory = async (currentUser, categoryId) => {
  const franchiseId = getFranchiseId(currentUser);
  const itemInUse = await InventoryItem.findOne({ franchiseId, categoryId });
  if (itemInUse) {
    throw new Error("Cannot delete category as it is associated with inventory items.");
  }
  const result = await InventoryCategory.findOneAndDelete({ _id: categoryId, franchiseId });
  if (!result) throw new Error("Category not found");
  return { message: "Category deleted successfully" };
};

/*
Low Stock
*/

const getLowStock =
  async (currentUser) => {

    let franchiseId;

    if (
      currentUser.role ===
      "FRANCHISE"
    ) {
      franchiseId =
        currentUser._id;
    } else {
      franchiseId =
        currentUser.franchiseId;
    }

    return await InventoryItem.find({
      franchiseId,
      $expr: {
        $lte: [
          "$currentStock",
          "$minimumStock"
        ]
      }
    });

};

/*
Get Categories
*/
const getCategories = async (currentUser) => {
  let franchiseId;

  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else {
    franchiseId = currentUser.franchiseId;
  }

  return await InventoryCategory.find({ franchiseId }).sort({ name: 1 });
};

/*
Get Transactions
*/
const getTransactions = async (currentUser, query = {}) => {
  const franchiseId = getFranchiseId(currentUser);
  const filter = { franchiseId };

  if (query.type && query.type !== "ALL") {
    filter.type = query.type;
  }

  if (query.search?.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), "i");
    const itemIds = await InventoryItem.find({
      franchiseId,
      $or: [{ itemName: regex }, { companyName: regex }],
    }).distinct("_id");

    filter.$or = [
      { itemId: { $in: itemIds } },
      { remarks: regex },
    ];
  }

  const pagination = getPagination(query);
  let transactionQuery = StockTransaction.find(filter)
    .populate("itemId", "itemName companyName unit")
    .populate("createdBy", "fullName role")
    .sort({ createdAt: -1 });

  if (!pagination.requested) {
    return { data: await transactionQuery };
  }

  const [data, total] = await Promise.all([
    transactionQuery.skip(pagination.skip).limit(pagination.limit),
    StockTransaction.countDocuments(filter),
  ]);

  return {
    data,
    pagination: buildPagination(
      total,
      pagination.page,
      pagination.limit
    ),
  };
};

  const getStockOutTransactions = async (currentUser) => {
  let franchiseId;

  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else {
    franchiseId = currentUser.franchiseId;
  }

  return await StockTransaction.find({ franchiseId, type: "STOCK_OUT" })
    .populate("itemId", "itemName companyName unit")
    .populate("createdBy", "fullName role")
    .sort({ createdAt: -1 });
  };

  const updateItem = async (currentUser, id, updateData, file = null) => {
    const franchiseId = getFranchiseId(currentUser);
    const payload = buildItemPayload(updateData, file);

    const item = await InventoryItem.findOneAndUpdate(
      { _id: id, franchiseId },
      { $set: payload },
      { new: true }
    ).populate("categoryId", "name");

    if (!item) {
      throw new Error("Item Not Found or you don't have permission to update it");
    }

    return item;
  };

  const deleteItem = async (currentUser, id) => {
    const franchiseId = getFranchiseId(currentUser);
    const item = await InventoryItem.findOneAndUpdate(
      { _id: id, franchiseId },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!item) {
      throw new Error("Item Not Found or you don't have permission to delete it");
    }

    return item;
  };

  module.exports = {
  createCategory,
  createItem,
  stockIn,
  stockOut,
  getItems,
  getLowStock,
  getCategories,
  getTransactions,
  getStockOutTransactions,
  updateItem,
  deleteItem,
  deleteCategory
  };
