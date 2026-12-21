const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Patient = require("../models/Patient");
const Diagnosis = require("../models/Diagnosis");
const MedicineSale = require("../models/MedicineSale");
const Visit = require("../models/Visit");
const Treatment = require("../models/Treatment");
const { getPagination, buildPagination } = require("../utils/pagination");
const cache = require("../utils/cache");

const ADMIN_STATS_TTL = 30 * 1000;

const REVENUE_SOURCES = [
  { model: () => MedicineSale, sum: "$totalAmount", field: "medicine" },
  { model: () => Visit, sum: { $ifNull: ["$paidAmount", "$consultationFee"] }, field: "consultation" },
  { model: () => Treatment, sum: "$billing.paid", field: "treatment" },
];

const groupRevenueByFranchise = (Model, sum) =>
  Model.aggregate([{ $group: { _id: "$franchiseId", total: { $sum: sum } } }]);

/*
Whole-network rollup behind a short TTL cache.

The previous version ran three full collection scans, a `User.find` and two
`countDocuments` calls strictly one after another - six serial round trips, all
repeated on every page click and every debounced keystroke. On a remote
deployment the round trips, not the data, are what cost the time.

Two changes fix that:

  1. Every query runs concurrently, so a request costs the slowest query rather
     than the sum of all of them. A cross-collection `$lookup` would fold this
     into a single round trip, but it returns inconsistent results on this
     deployment, so the join stays in Node.
  2. The rollup is only a handful of numbers per franchise, so it is cached
     for `ADMIN_STATS_TTL` and shared between concurrent callers. Paging and
     searching then run against that snapshot and cost no database round trips
     at all.

Note that the three aggregations are deliberately not `$in`-filtered: they sum
every revenue row in the network, so the planner reads a collation scan either
way and a filter would only add work.
*/
const getRevenueSnapshot = () =>
  cache.remember("admin-stats:snapshot", ADMIN_STATS_TTL, async () => {
    const [franchises, counts, ...grouped] = await Promise.all([
      User.find({ role: "FRANCHISE" }).select("_id fullName").lean(),
      Promise.all([
        User.countDocuments({ role: "DOCTOR" }),
        Patient.estimatedDocumentCount(),
      ]),
      ...REVENUE_SOURCES.map(({ model, sum }) =>
        groupRevenueByFranchise(model(), sum)
      ),
    ]);

    const rows = new Map();

    franchises.forEach((franchise) => {
      rows.set(franchise._id.toString(), {
        franchiseId: franchise._id,
        franchiseName: franchise.fullName || "",
        medicine: 0,
        consultation: 0,
        treatment: 0,
        total: 0,
      });
    });

    REVENUE_SOURCES.forEach(({ field }, index) => {
      grouped[index].forEach((entry) => {
        // Revenue whose franchise no longer exists is skipped, as before.
        const row = rows.get(entry._id?.toString());
        if (!row) return;
        row[field] = entry.total;
        row.total += entry.total;
      });
    });

    const all = Array.from(rows.values())
      .map((row) => ({
        ...row,
        patientsRevenue: row.consultation + row.treatment,
        inventoryRevenue: row.medicine,
      }))
      .sort(
        (a, b) => b.total - a.total || a.franchiseName.localeCompare(b.franchiseName)
      );

    return {
      all,
      totalRevenue: all.reduce((sum, row) => sum + row.total, 0),
      patientsRevenue: all.reduce((sum, row) => sum + row.patientsRevenue, 0),
      inventoryRevenue: all.reduce((sum, row) => sum + row.inventoryRevenue, 0),
      topPerforming: all[0]?.franchiseName || null,
      totalFranchises: all.length,
      totalDoctors: counts[0],
      totalPatients: counts[1],
    };
  });

const getAdminStats = async (currentUser, query = {}) => {
  const { requested, page, limit, skip } = getPagination(query);
  const snapshot = await getRevenueSnapshot();
  const search = query.search?.trim().toLowerCase();

  // Search and paging run against the cached snapshot, so only the rows sent to
  // the browser change with the query - the database is not touched.
  const searched = search
    ? snapshot.all.filter((row) =>
        row.franchiseName.toLowerCase().includes(search)
      )
    : snapshot.all;

  return {
    overall: {
      totalRevenue: snapshot.totalRevenue,
      patientsRevenue: snapshot.patientsRevenue,
      inventoryRevenue: snapshot.inventoryRevenue,
      totalFranchises: snapshot.totalFranchises,
      totalDoctors: snapshot.totalDoctors,
      totalPatients: snapshot.totalPatients,
    },
    topPerforming: snapshot.topPerforming,
    revenueByFranchise: requested
      ? searched.slice(skip, skip + limit)
      : searched,
    revenuePagination: buildPagination(searched.length, page, limit),
  };
};

const getAdminSystemOverview = async (filters = {}) => {
  const { startDate, endDate } = filters;

  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.createdAt.$lte = end;
    }
  }

  // Aggregate stats across all franchises
  const totalRevenueMS = await MedicineSale.aggregate([
    { $match: dateFilter },
    { $group: { _id: null, total: { $sum: "$totalAmount" } } }
  ]);

  const consultationRevenue = await Visit.aggregate([
    { $match: dateFilter },
    { $group: { _id: null, total: { $sum: { $ifNull: ["$paidAmount", "$consultationFee"] } } } }
  ]);

  const treatmentRevenue = await Treatment.aggregate([
    { $match: dateFilter },
    { $group: { _id: null, total: { $sum: "$billing.paid" } } }
  ]);

  const consultationTypeDist = await Diagnosis.aggregate([
    { $match: dateFilter },
    { $addFields: { consultationType: { $ifNull: ["$consultationType", "General"] } } },
    { $group: { _id: "$consultationType", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { name: "$_id", count: 1, _id: 0 } }
  ]);

  const totalFranchises = await User.countDocuments({ role: "FRANCHISE" });
  const totalDoctors = await User.countDocuments({ role: "DOCTOR" });
  const totalPatients = await Patient.countDocuments(dateFilter);

  // Revenue by Franchise
  const revByFranchise = await MedicineSale.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$franchiseId", medicine: { $sum: "$totalAmount" } } },
    { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "franchise" } },
    { $unwind: "$franchise" },
    { $project: { name: "$franchise.fullName", medicine: 1 } }
  ]);

  const treatByFranchise = await Treatment.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$franchiseId", treatment: { $sum: "$billing.paid" } } }
  ]);

  const visitByFranchise = await Visit.aggregate([
    { $match: dateFilter },
    { $group: { _id: "$franchiseId", consultation: { $sum: { $ifNull: ["$paidAmount", "$consultationFee"] } } } }
  ]);

  // Combine into a clean map
  const statsMap = {};
  revByFranchise.forEach(f => {
    statsMap[f._id.toString()] = { name: f.name, medicine: f.medicine, treatment: 0, consultation: 0, total: f.medicine };
  });

  treatByFranchise.forEach(f => {
    const fid = f._id.toString();
    if (statsMap[fid]) {
      statsMap[fid].treatment = f.treatment;
      statsMap[fid].total += f.treatment;
    }
  });

  visitByFranchise.forEach(f => {
    const fid = f._id.toString();
    if (statsMap[fid]) {
      statsMap[fid].consultation = f.consultation;
      statsMap[fid].total += f.consultation;
    }
  });

  const revenueTrend = []; 
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0,0,0,0);
    revenueTrend.push({ date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), revenue: 0 });
  }

  return {
    summary: {
      totalRevenue: (totalRevenueMS[0]?.total || 0) + (consultationRevenue[0]?.total || 0) + (treatmentRevenue[0]?.total || 0),
      patientsRevenue: (consultationRevenue[0]?.total || 0) + (treatmentRevenue[0]?.total || 0),
      inventoryRevenue: totalRevenueMS[0]?.total || 0,
      franchises: totalFranchises,
      doctors: totalDoctors,
      patients: totalPatients
    },
    revenueByFranchise: Object.values(statsMap).sort((a, b) => b.total - a.total),
    consultationTypeDistribution: consultationTypeDist,
    charts: {
      revenueTrend,
      categoryDistribution: [
        { name: "Pharmacy", value: totalRevenueMS[0]?.total || 0 },
        { name: "Consultation", value: consultationRevenue[0]?.total || 0 },
        { name: "Treatment", value: treatmentRevenue[0]?.total || 0 }
      ].filter(c => c.value > 0)
    }
  };
};

const getPaginatedUsers = async (role, currentUser, filters = {}) => {
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 10;
  const skip = (page - 1) * limit;

  const query = { role };
  
  if (currentUser.role === "FRANCHISE") {
    query.parentId = currentUser._id;
  } else if (filters.franchiseId) {
    query.parentId = filters.franchiseId;
  }

  if (filters.search) {
    query.$or = [
      { fullName: { $regex: filters.search, $options: "i" } },
      { email: { $regex: filters.search, $options: "i" } },
      { mobile: { $regex: filters.search, $options: "i" } }
    ];
  }

  const users = await User.find(query)
    .populate("parentId", "fullName")
    .populate("franchiseId", "fullName")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .select("-password");

  const total = await User.countDocuments(query);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};

const getFranchiseStats = async (currentUser) => {
  let franchiseId;

  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else if (currentUser.franchiseId) {
    franchiseId = currentUser.franchiseId;
  } else {
    throw new Error("Franchise not found");
  }

  // Aggregate Medicine Sales Revenue
  const medicineSales = await MedicineSale.aggregate([
    { $match: { franchiseId: franchiseId } },
    { $group: { _id: null, total: { $sum: "$totalAmount" } } },
  ]);

  // Aggregate Consultation Fees Revenue
  const visitConsultations = await Visit.aggregate([
    { $match: { franchiseId: franchiseId } },
    { $group: { _id: null, total: { $sum: { $ifNull: ["$paidAmount", "$consultationFee"] } } } },
  ]);

  // Aggregate Treatment Revenue (paid amount)
  const treatmentRevenue = await Treatment.aggregate([
    { $match: { franchiseId: franchiseId } },
    { $group: { _id: null, total: { $sum: "$billing.paid" } } },
  ]);

  const medicineRev = medicineSales[0]?.total || 0;
  const visitRev = visitConsultations[0]?.total || 0;
  const treatRev = treatmentRevenue[0]?.total || 0;

  // Counts
  const doctorsCount = await User.countDocuments({
    role: "DOCTOR",
    parentId: franchiseId,
  });
  const receptionistsCount = await User.countDocuments({
    role: "RECEPTIONIST",
    parentId: franchiseId,
  });
  const inventoryManagersCount = await User.countDocuments({
    role: "INVENTORY_MANAGER",
    parentId: franchiseId,
  });
  const patientsCount = await Patient.countDocuments({
    franchiseId: franchiseId,
  });

  return {
    revenue: {
      medicine: medicineRev,
      consultation: visitRev,
      treatment: treatRev,
      patientsRevenue: visitRev + treatRev,
      inventoryRevenue: medicineRev,
      total: medicineRev + visitRev + treatRev,
    },
    counts: {
      doctors: doctorsCount,
      receptionists: receptionistsCount,
      inventoryManagers: inventoryManagersCount,
      patients: patientsCount,
    },
  };
};

const getDoctorDropdown = async (currentUser) => {
  let franchiseId;

  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else {
    franchiseId = currentUser.franchiseId;
  }

  if (!franchiseId) {
    throw new Error("Franchise Not Found");
  }

  return await User.find({
    role: "DOCTOR",
    parentId: franchiseId,
    isActive: true
  })
    .select("_id fullName")
    .sort({ fullName: 1 });
};

const createUser = async (currentUser, userData) => {
  const { fullName, mobile, email, password, role, franchiseId, permissions = [] } = userData;

  const existingUser = await User.findOne({
    $or: [{ email }, { mobile }]
  });

  if (existingUser) {
    throw new Error(`User already exists: ${existingUser.email} | ${existingUser.mobile}`);
  }

  // STAFF HIERARCHY
  let parentId = currentUser._id;
  let finalFranchiseId = null;

  if (["DOCTOR", "RECEPTIONIST", "INVENTORY_MANAGER", "TREATMENT_MANAGER"].includes(role)) {
    if (currentUser.role === "FRANCHISE") {
      finalFranchiseId = currentUser._id;
      parentId = currentUser._id;
    } else if (["ADMIN", "SUPER_ADMIN"].includes(currentUser.role)) {
      if (!franchiseId) throw new Error("Franchise selection is required for staff creation");
      finalFranchiseId = franchiseId;
      parentId = franchiseId;
    }
  } else if (role === "FRANCHISE") {
    parentId = currentUser._id;
  }

  // Auto-inherit franchise permissions for staff created by a franchise
  let effectivePermissions = permissions;
  if (currentUser.role === "FRANCHISE" && ["DOCTOR", "RECEPTIONIST", "INVENTORY_MANAGER", "TREATMENT_MANAGER"].includes(role)) {
    if (!effectivePermissions || effectivePermissions.length === 0) {
      effectivePermissions = currentUser.permissions || [];
    }
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    fullName,
    mobile,
    email,
    password: hashedPassword,
    role,
    parentId,
    franchiseId: finalFranchiseId,
    permissions: effectivePermissions,
    createdBy: currentUser._id,
  });

  return user;
};

const updateSignature = async (currentUser, signatureData) => {
  const { digitalSignature } = signatureData;
  if (!digitalSignature) {
    throw new Error("Digital signature is required");
  }

  const updatedUser = await User.findByIdAndUpdate(
    currentUser._id,
    { $set: { digitalSignature } },
    { new: true }
  ).select("-password");

  return updatedUser;
};

const updateUser = async (currentUser, id, updateData) => {
  const user = await User.findById(id);
  if (!user) {
    throw new Error("User not found");
  }

  // FRANCHISE can only update staff within its own branch
  if (currentUser.role === "FRANCHISE" && String(user.parentId) !== String(currentUser._id)) {
    throw new Error("You can only update users within your branch");
  }

  const allowedUpdates = ["fullName", "mobile", "email", "permissions", "digitalSignature"];
  const updates = {};
  for (const key of allowedUpdates) {
    if (updateData[key] !== undefined) {
      updates[key] = updateData[key];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new Error("No valid fields to update");
  }

  const updatedUser = await User.findByIdAndUpdate(id, { $set: updates }, { new: true }).select("-password");
  return updatedUser;
};

const getUsers = async (currentUser) => {
  // SUPER ADMIN and ADMIN can see everything
  if (["SUPER_ADMIN", "ADMIN"].includes(currentUser.role)) {
    return await User.find({})
      .populate("franchiseId", "fullName")
      .select("-password")
      .sort({ createdAt: -1 });
  }

  // FRANCHISE
  if (currentUser.role === "FRANCHISE") {
    return await User.find({ parentId: currentUser._id })
      .populate("franchiseId", "fullName")
      .select("-password")
      .sort({ createdAt: -1 });
  }

  // DOCTOR / RECEPTIONIST / INVENTORY_MANAGER / TREATMENT_MANAGER
  return await User.find({ _id: currentUser._id })
    .populate("franchiseId", "fullName")
    .select("-password");
};

const getAdmins = async () => {
  return await User.find({ role: "ADMIN" })
    .select("-password")
    .sort({ createdAt: -1 });
};

const getFranchiseDoctors = async (currentUser) => {
  let franchiseId;

  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else if (currentUser.franchiseId) {
    franchiseId = currentUser.franchiseId;
  } else {
    throw new Error("User does not belong to a franchise");
  }

  return await User.find({ role: "DOCTOR", parentId: franchiseId })
    .select("-password")
    .sort({ createdAt: -1 });
};

const updateHospitalBranding = async (userId, brandingData) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  if (user.role !== "FRANCHISE") {
    throw new Error("Only franchises can have hospital branding");
  }

  // Update branding fields
  const fields = [
    "hospitalName",
    "hospitalLogo",
    "hospitalAddress",
    "hospitalContact",
    "hospitalEmail",
    "hospitalWebsite",
    "headerText",
    "footerText"
  ];

  fields.forEach(field => {
    if (brandingData[field] !== undefined) {
      user[field] = brandingData[field];
    }
  });

  await user.save();
  return user;
};

const getBranding = async (currentUser) => {
  const fields =
    "hospitalName hospitalLogo hospitalAddress hospitalContact hospitalEmail hospitalWebsite headerText footerText";

  let franchiseId;
  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else if (currentUser.franchiseId) {
    franchiseId = currentUser.franchiseId;
  }

  /*
  Network roles (SUPER_ADMIN / ADMIN) have no franchise of their own, but they
  keep branding on their own user record via PUT /users/branding. Fall back to
  that so downloads and casepapers still work for them.
  */
  if (!franchiseId) {
    const own = await User.findById(currentUser._id).select(fields);
    return (
      own || {
        hospitalName: "",
        hospitalLogo: "",
        hospitalAddress: "",
        hospitalContact: "",
        hospitalEmail: "",
        hospitalWebsite: "",
        headerText: "",
        footerText: "",
      }
    );
  }

  const franchise = await User.findById(franchiseId).select(fields);

  return franchise;
};

const getRevenueAnalytics = async (currentUser, filters = {}) => {
  let franchiseId;
  if (currentUser.role === "FRANCHISE") {
    franchiseId = currentUser._id;
  } else if (currentUser.franchiseId) {
    franchiseId = currentUser.franchiseId;
  } else {
    throw new Error("Franchise not found");
  }

  const { startDate, endDate, paymentMode, doctorId, status } = filters;

  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.createdAt.$lte = end;
    }
  }

  const commonMatch = { franchiseId, ...dateFilter };
  if (doctorId && mongoose.Types.ObjectId.isValid(doctorId)) {
    commonMatch.doctorId = new mongoose.Types.ObjectId(doctorId);
  }

  // 1. Fetch Visits (Consultations)
  const visitMatch = { ...commonMatch };
  if (paymentMode) visitMatch.paymentMode = paymentMode;
  
  const visits = await Visit.find(visitMatch)
    .populate("patientId", "firstName lastName mobile uhid")
    .populate("doctorId", "fullName")
    .sort({ createdAt: -1 });

  // 2. Fetch Medicine Sales
  const saleMatch = { ...commonMatch };
  if (paymentMode) saleMatch.paymentMode = paymentMode;
  if (status) saleMatch.paymentStatus = status;

  const sales = await MedicineSale.find(saleMatch)
    .populate("patientId", "firstName lastName mobile uhid")
    .populate("doctorId", "fullName")
    .sort({ createdAt: -1 });

  // 3. Fetch Treatments
  const treatmentMatch = { ...commonMatch };
  if (paymentMode) treatmentMatch["billing.paymentMode"] = paymentMode;
  if (status) treatmentMatch["billing.paymentStatus"] = status;

  const treatments = await Treatment.find(treatmentMatch)
    .populate("patientId", "firstName lastName mobile uhid")
    .populate("doctorId", "fullName")
    .sort({ createdAt: -1 });

  // Combine into unified transactions
  const transactions = [
    ...visits.map(v => ({
      _id: v._id,
      invoiceNo: `CON-${v._id.toString().slice(-6).toUpperCase()}`,
      date: v.createdAt,
      patientName: `${v.patientId?.firstName || ""} ${v.patientId?.lastName || ""}`,
      mobile: v.patientId?.mobile,
      uhid: v.patientId?.uhid,
      doctorName: v.doctorId?.fullName,
      treatmentType: "Consultation",
      amount: v.totalAmount ?? v.consultationFee,
      discount: v.discount ?? 0,
      paidAmount: v.paidAmount ?? v.consultationFee,
      balanceDue: v.balanceDue ?? 0,
      paymentMethod: v.paymentMode || "CASH",
      status: v.paymentStatus || "PAID",
      type: "CONSULTATION"
    })),
    ...sales.map(s => ({
      _id: s._id,
      invoiceNo: s.saleNo,
      date: s.createdAt,
      patientName: `${s.patientId?.firstName || ""} ${s.patientId?.lastName || ""}`,
      mobile: s.patientId?.mobile,
      uhid: s.patientId?.uhid,
      doctorName: s.doctorId?.fullName,
      treatmentType: "Pharmacy",
      amount: s.totalAmount,
      discount: 0,
      paidAmount: s.paymentStatus === "PAID" ? s.totalAmount : 0,
      paymentMethod: s.paymentMode || "CASH",
      status: s.paymentStatus || "PAID",
      type: "PHARMACY"
    })),
    ...treatments.map(t => ({
      _id: t._id,
      invoiceNo: t.treatmentNo,
      date: t.createdAt,
      patientName: `${t.patientId?.firstName || ""} ${t.patientId?.lastName || ""}`,
      mobile: t.patientId?.mobile,
      uhid: t.patientId?.uhid,
      doctorName: t.doctorId?.fullName,
      treatmentType: t.treatmentType,
      amount: t.billing?.total || 0,
      discount: t.billing?.discount || 0,
      paidAmount: t.billing?.paid || 0,
      paymentMethod: t.billing?.paymentMode || "CASH",
      status: t.billing?.paymentStatus || "UNPAID",
      type: "TREATMENT"
    }))
  ].sort((a, b) => new Date(b.date) - new Date(a.date));

  // Calculate Summary
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const summary = {
    totalRevenue: transactions.reduce((acc, t) => acc + t.paidAmount, 0),
    patientsRevenue: transactions.filter(t => t.type === "CONSULTATION" || t.type === "TREATMENT").reduce((acc, t) => acc + t.paidAmount, 0),
    inventoryRevenue: transactions.filter(t => t.type === "PHARMACY").reduce((acc, t) => acc + t.paidAmount, 0),
    todayRevenue: transactions.filter(t => new Date(t.date) >= today).reduce((acc, t) => acc + t.paidAmount, 0),
    thisMonthRevenue: transactions.filter(t => new Date(t.date) >= thisMonth).reduce((acc, t) => acc + t.paidAmount, 0),
    cashPayments: transactions.filter(t => t.paymentMethod === "CASH").reduce((acc, t) => acc + t.paidAmount, 0),
    upiPayments: transactions.filter(t => t.paymentMethod === "UPI").reduce((acc, t) => acc + t.paidAmount, 0),
    cardPayments: transactions.filter(t => t.paymentMethod === "CARD").reduce((acc, t) => acc + t.paidAmount, 0),
    pendingPayments: transactions.filter(t => t.status === "PENDING" || t.status === "PARTIAL" || t.status === "UNPAID" || t.status === "WAITING").reduce((acc, t) => acc + (t.amount - t.paidAmount), 0),
    refundedAmount: transactions.filter(t => t.status === "REFUNDED").reduce((acc, t) => acc + t.amount, 0),
    avgBillValue: transactions.length > 0 ? (transactions.reduce((acc, t) => acc + t.amount, 0) / transactions.length) : 0
  };

  // Prepare Chart Data (Revenue by Category)
  const revenueByCategory = [
    { name: "Consultation", value: transactions.filter(t => t.type === "CONSULTATION").reduce((acc, t) => acc + t.paidAmount, 0) },
    { name: "Pharmacy", value: transactions.filter(t => t.type === "PHARMACY").reduce((acc, t) => acc + t.paidAmount, 0) },
    { name: "Treatment", value: transactions.filter(t => t.type === "TREATMENT").reduce((acc, t) => acc + t.paidAmount, 0) }
  ].filter(c => c.value > 0);

  // Prepare Trend Data (Last 7 days)
  const trendData = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dayEnd = new Date(d);
    dayEnd.setHours(23, 59, 59, 999);
    
    const dayRev = transactions
      .filter(t => new Date(t.date) >= d && new Date(t.date) <= dayEnd)
      .reduce((acc, t) => acc + t.paidAmount, 0);
      
    trendData.push({
      date: d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" }),
      revenue: dayRev
    });
  }

  return {
    summary,
    transactions,
    charts: {
      revenueByCategory,
      trendData,
      paymentModes: [
        { name: "Cash", value: summary.cashPayments },
        { name: "UPI", value: summary.upiPayments },
        { name: "Card", value: summary.cardPayments }
      ].filter(p => p.value > 0)
    }
  };
};

module.exports = {
  createUser,
  updateUser,
  updateSignature,
  getUsers,
  getAdmins,
  getFranchiseDoctors,
  getDoctorDropdown,
  updateHospitalBranding,
  getBranding,
  getFranchiseStats,
  getAdminStats,
  getRevenueAnalytics,
  getAdminSystemOverview,
  getDoctors: (currentUser, filters) => getPaginatedUsers("DOCTOR", currentUser, filters),
  getReceptionists: (currentUser, filters) => getPaginatedUsers("RECEPTIONIST", currentUser, filters),
  getInventoryManagers: (currentUser, filters) => getPaginatedUsers("INVENTORY_MANAGER", currentUser, filters),
  getFranchises: (currentUser, filters) => getPaginatedUsers("FRANCHISE", currentUser, filters),
};
