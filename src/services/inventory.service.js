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

/*
Create Item
*/

const createItem = async (
  currentUser,
  data
) => {

  const franchiseId =
    currentUser.franchiseId ||
    currentUser._id;

  const existingItem = await InventoryItem.findOne({
    franchiseId,
    itemCode: data.itemCode,
  });

  if (existingItem) {
    throw new Error("Item code already exists in this franchise");
  }

  const item =
    await InventoryItem.create({
      ...data,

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

  item.currentStock += quantity;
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
  item.currentStock -= quantity;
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
  const franchiseId = getFranchiseId(currentUser);
  const filter = { franchiseId };
  const search = query.search?.trim();

  if (query.active === "true") {
    filter.isActive = true;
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
      { itemCode: regex },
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
      $or: [{ itemName: regex }, { itemCode: regex }],
    }).distinct("_id");

    filter.$or = [
      { itemId: { $in: itemIds } },
      { remarks: regex },
    ];
  }

  const pagination = getPagination(query);
  let transactionQuery = StockTransaction.find(filter)
    .populate("itemId", "itemName itemCode unit")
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
    .populate("itemId", "itemName itemCode unit")
    .populate("createdBy", "fullName role")
    .sort({ createdAt: -1 });
  };

  const updateItem = async (currentUser, id, updateData) => {
    const franchiseId = getFranchiseId(currentUser);
    
    // Do not allow updating itemCode to an existing one if it's not the same item
    if (updateData.itemCode) {
      const existing = await InventoryItem.findOne({ franchiseId, itemCode: updateData.itemCode });
      if (existing && existing._id.toString() !== id) {
        throw new Error("Item code already exists");
      }
    }

    const item = await InventoryItem.findOneAndUpdate(
      { _id: id, franchiseId },
      { $set: updateData },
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
