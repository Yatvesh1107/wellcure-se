const MedicineSale = require("../models/MedicineSale");
const MedicineSaleItem = require("../models/MedicineSaleItem");
const InventoryItem = require("../models/InventoryItem");
const StockTransaction = require("../models/StockTransaction");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Diagnosis = require("../models/Diagnosis");
const {
  getPagination,
  buildPagination,
  escapeRegex,
} = require("../utils/pagination");
const { deductStockFEFO } = require("../utils/batchHelpers");

const getFranchiseId = (currentUser) =>
  currentUser.role === "FRANCHISE"
    ? currentUser._id
    : currentUser.franchiseId;

const generateSaleNo = async () => {
  const lastSale = await MedicineSale.findOne().sort({ createdAt: -1 });

  if (!lastSale) {
    return "SAL000001";
  }

  const num = Number.parseInt(lastSale.saleNo.replace("SAL", ""), 10);
  return `SAL${String(num + 1).padStart(6, "0")}`;
};

const normalizeItems = (data) => {
  const rawItems = Array.isArray(data.items)
    ? data.items
    : data.itemId
      ? [{ itemId: data.itemId, quantity: data.quantity }]
      : [];

  const quantities = new Map();

  for (const item of rawItems) {
    const quantity = Number(item.quantity);

    if (!item.itemId || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Each medicine requires a valid item and quantity");
    }

    const key = String(item.itemId);
    quantities.set(key, (quantities.get(key) || 0) + quantity);
  }

  if (quantities.size === 0) {
    throw new Error("At least one medicine is required");
  }

  return [...quantities].map(([itemId, quantity]) => ({
    itemId,
    quantity,
  }));
};

const resolveDoctorId = async (currentUser, data, patient) => {
  if (currentUser.role === "DOCTOR") {
    return currentUser._id;
  }

  if (data.diagnosisId) {
    const diagnosis = await Diagnosis.findOne({
      _id: data.diagnosisId,
      patientId: patient._id,
    }).select("doctorId");

    if (!diagnosis) {
      throw new Error("Prescription not found for this patient");
    }

    return diagnosis.doctorId;
  }

  if (!data.doctorId) {
    throw new Error("Doctor is required");
  }

  return data.doctorId;
};

const createSale = async (currentUser, data) => {
  const franchiseId = getFranchiseId(currentUser);

  if (!franchiseId) {
    throw new Error("Franchise not found");
  }

  const patient = await Patient.findOne({
    _id: data.patientId,
    franchiseId,
  });

  if (!patient) {
    throw new Error("Patient not found in this franchise");
  }

  const doctorId = await resolveDoctorId(currentUser, data, patient);
  const doctor = await User.findOne({
    _id: doctorId,
    role: "DOCTOR",
    $or: [{ franchiseId }, { parentId: franchiseId }],
  }).select("_id");

  if (!doctor) {
    throw new Error("Doctor not found in this franchise");
  }

  const requestedItems = normalizeItems(data);
  const inventoryItems = await InventoryItem.find({
    _id: { $in: requestedItems.map((item) => item.itemId) },
    franchiseId,
    isActive: true,
  });

  if (inventoryItems.length !== requestedItems.length) {
    throw new Error("One or more medicines are unavailable");
  }

  const inventoryById = new Map(
    inventoryItems.map((item) => [String(item._id), item])
  );

  for (const requested of requestedItems) {
    const inventoryItem = inventoryById.get(requested.itemId);

    if (inventoryItem.currentStock < requested.quantity) {
      throw new Error(`${inventoryItem.itemName} stock insufficient`);
    }
  }

  const saleNo = await generateSaleNo();
  const sale = await MedicineSale.create({
    saleNo,
    patientId: patient._id,
    doctorId,
    diagnosisId: data.diagnosisId,
    franchiseId,
    createdBy: currentUser._id,
  });

  let totalAmount = 0;
  const saleItems = [];
  const transactions = [];

  for (const requested of requestedItems) {
    const inventoryItem = inventoryById.get(requested.itemId);
    const previousStock = inventoryItem.currentStock;
    const lineTotal = requested.quantity * inventoryItem.sellingPrice;

    deductStockFEFO(inventoryItem, requested.quantity);
    const afterStock = inventoryItem.currentStock;
    await inventoryItem.save();

    totalAmount += lineTotal;
    saleItems.push({
      saleId: sale._id,
      itemId: inventoryItem._id,
      quantity: requested.quantity,
      sellingPrice: inventoryItem.sellingPrice,
      totalAmount: lineTotal,
    });
    transactions.push({
      itemId: inventoryItem._id,
      type: "SALE",
      quantity: requested.quantity,
      previousStock,
      afterStock,
      remarks: `Medicine sale ${saleNo}`,
      franchiseId,
      createdBy: currentUser._id,
    });
  }

  await Promise.all([
    MedicineSaleItem.insertMany(saleItems),
    StockTransaction.insertMany(transactions),
  ]);

  sale.totalAmount = totalAmount;
  await sale.save();

  return sale.populate([
    { path: "patientId", select: "uhid firstName lastName" },
    { path: "doctorId", select: "fullName" },
  ]);
};

const getSales = async (currentUser, query = {}) => {
  const isNetworkRole = ["ADMIN", "SUPER_ADMIN"].includes(currentUser.role);
  const franchiseId = getFranchiseId(currentUser);
  const filter = isNetworkRole
    ? (query.franchiseId ? { franchiseId: query.franchiseId } : {})
    : { franchiseId };
  const search = query.search?.trim();

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    const patientFilter = {
      ...(filter.franchiseId ? { franchiseId: filter.franchiseId } : {}),
      $or: [
        { firstName: regex },
        { lastName: regex },
        { uhid: regex },
      ],
    };
    const doctorFilter = {
      role: "DOCTOR",
      ...(filter.franchiseId
        ? { $or: [{ franchiseId: filter.franchiseId }, { parentId: filter.franchiseId }] }
        : {}),
      fullName: regex,
    };
    const [patientIds, doctorIds] = await Promise.all([
      Patient.find(patientFilter).distinct("_id"),
      User.find(doctorFilter).distinct("_id"),
    ]);

    filter.$or = [
      { saleNo: regex },
      { patientId: { $in: patientIds } },
      { doctorId: { $in: doctorIds } },
    ];
  }

  const pagination = getPagination(query);
  let saleQuery = MedicineSale.find(filter)
    .populate("patientId", "uhid firstName lastName")
    .populate("doctorId", "fullName")
    .populate("franchiseId", "fullName")
    .sort({ createdAt: -1 });

  if (pagination.requested) {
    saleQuery = saleQuery.skip(pagination.skip).limit(pagination.limit);
  }

  const [sales, total] = await Promise.all([
    saleQuery,
    pagination.requested ? MedicineSale.countDocuments(filter) : null,
  ]);

  const lineItems = await MedicineSaleItem.find({
    saleId: { $in: sales.map((sale) => sale._id) },
  }).populate("itemId", "itemName companyName unit");

  const itemsBySale = lineItems.reduce((map, item) => {
    const key = String(item.saleId);
    map[key] = [...(map[key] || []), item];
    return map;
  }, {});

  const data = sales.map((sale) => ({
    ...sale.toObject(),
    items: itemsBySale[String(sale._id)] || [],
  }));

  return {
    data,
    pagination: pagination.requested
      ? buildPagination(total, pagination.page, pagination.limit)
      : undefined,
  };
};

const getPendingPrescriptions = async (currentUser) => {
  const franchiseId = getFranchiseId(currentUser);
  const patientIds = await Patient.find({ franchiseId }).distinct("_id");
  
  const diagnoses = await Diagnosis.find({
    patientId: { $in: patientIds },
    "prescription.0": { $exists: true }
  })
  .populate("patientId", "firstName lastName uhid mobile")
  .populate("doctorId", "fullName")
  .populate("prescription.itemId", "itemName currentStock sellingPrice")
  .sort({ createdAt: -1 });

  const dispensedDiagnosisIds = await MedicineSale.find({
    diagnosisId: { $in: diagnoses.map(d => d._id) }
  }).distinct("diagnosisId");

  const dispensedSet = new Set(dispensedDiagnosisIds.map(id => String(id)));
  return diagnoses.filter(d => !dispensedSet.has(String(d._id)));
};

module.exports = {
  createSale,
  getSales,
  getPendingPrescriptions,
};
