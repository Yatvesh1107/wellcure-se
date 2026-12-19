const Treatment = require("../models/Treatment");
const Patient = require("../models/Patient");
const {
  getPagination,
  buildPagination,
  escapeRegex,
} = require("../utils/pagination");

const NETWORK_ROLES = ["SUPER_ADMIN", "ADMIN"];

const isNetworkRole = (currentUser) => NETWORK_ROLES.includes(currentUser.role);

const getFranchiseId = (currentUser) =>
  currentUser.role === "FRANCHISE"
    ? currentUser._id
    : currentUser.franchiseId;

/*
Franchise filter for read queries.
Returns an empty object for network roles (SUPER_ADMIN / ADMIN) so they can
read across every franchise.
*/
const getReadScope = (currentUser) => {
  if (isNetworkRole(currentUser)) return {};
  return { franchiseId: getFranchiseId(currentUser) };
};

const generateTreatmentNo = async () => {
  const last = await Treatment.findOne().sort({ createdAt: -1 });
  const number = last
    ? Number.parseInt(last.treatmentNo.replace("TRT", ""), 10) + 1
    : 1;
  return `TRT${String(number).padStart(6, "0")}`;
};

const calculateBilling = (treatmentData) => {
  const pricePerSession = Number(treatmentData.pricePerSession) || 0;
  const totalSessions = Number(treatmentData.totalSessions) || 0;
  const subtotal = pricePerSession * totalSessions;

  const billing = treatmentData.billing || {};
  const discount = Math.min(Math.max(Number(billing.discount) || 0, 0), subtotal);
  const tax = Math.max(Number(billing.tax) || 0, 0);
  const total = Math.max(subtotal - discount + tax, 0);

  const payments = treatmentData.payments || [];
  const paid = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const balance = total - paid;

  return {
    subtotal,
    discount,
    tax,
    total,
    paid,
    balance,
    paymentStatus: balance <= 0 ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID",
    paymentMode: payments.length > 0 ? payments[payments.length - 1].paymentMode : billing.paymentMode || "",
  };
};

const createTreatment = async (currentUser, data) => {
  const franchiseId = getFranchiseId(currentUser);
  const patient = await Patient.findOne({
    _id: data.patientId,
    franchiseId,
  });

  if (!patient) {
    throw new Error("Patient not found in this franchise");
  }

  const status = data.status || "RECOMMENDED";
  const pricePerSession = Number(data.pricePerSession || data.price) || 0;
  const totalSessions = Math.max(Number(data.totalSessions || data.sessions) || 0, 0);
  
  const payments = [];
  if (data.paid > 0) {
    payments.push({
      amount: data.paid,
      paymentMode: data.paymentMode || "CASH",
      receivedBy: currentUser._id,
      notes: "Initial payment during creation",
    });
  }

  const billing = calculateBilling({
    pricePerSession,
    totalSessions,
    payments,
    billing: {
      discount: data.discount,
      tax: data.tax,
    },
  });

  const treatmentData = {
    treatmentNo: await generateTreatmentNo(),
    patientId: patient._id,
    doctorId: currentUser.role === "DOCTOR" ? currentUser._id : data.doctorId,
    diagnosisId: data.diagnosisId,
    treatmentType: data.treatmentType,
    packageName: data.packageName,
    notes: data.notes,
    status,
    pricePerSession,
    totalSessions,
    payments,
    billing,
    franchiseId,
    createdBy: currentUser._id,
  };

  if (status !== "RECOMMENDED" && totalSessions > 0) {
    treatmentData.sessions = Array.from({ length: totalSessions }, (_, index) => ({
      sessionNo: index + 1,
    }));
  }

  return Treatment.create(treatmentData);
};

const createFromDiagnosis = async (currentUser, diagnosis, treatments = []) =>
  Promise.all(
    treatments.map((item) =>
      createTreatment(currentUser, {
        ...item,
        patientId: diagnosis.patientId,
        doctorId: diagnosis.doctorId,
        diagnosisId: diagnosis._id,
      })
    )
  );

const getTreatments = async (currentUser, query = {}) => {
  const filter = getReadScope(currentUser);
  const networkScope = isNetworkRole(currentUser);

  if (query.status && query.status !== "ALL") {
    filter.status = query.status;
  }

  if (query.patientId) {
    filter.patientId = query.patientId;
  }

  if (query.franchiseId && networkScope) {
    filter.franchiseId = query.franchiseId;
  }

  if (query.search?.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), "i");
    const patientQuery = {
      $or: [
        { firstName: regex },
        { middleName: regex },
        { lastName: regex },
        { uhid: regex },
        { mobile: regex },
      ],
    };

    if (!networkScope) {
      patientQuery.franchiseId = getFranchiseId(currentUser);
    }

    const patientIds = await Patient.find(patientQuery).distinct("_id");

    filter.$or = [
      { treatmentNo: regex },
      { treatmentType: regex },
      { packageName: regex },
      { patientId: { $in: patientIds } },
    ];
  }

  const pagination = getPagination(query);
  let treatmentQuery = Treatment.find(filter)
    .populate("patientId", "uhid firstName middleName lastName mobile age gender")
    .populate("doctorId", "fullName digitalSignature")
    .populate("sessions.performedBy", "fullName")
    .sort({ createdAt: -1 });

  if (pagination.requested) {
    treatmentQuery = treatmentQuery
      .skip(pagination.skip)
      .limit(pagination.limit);
  }

  const [data, total] = await Promise.all([
    treatmentQuery,
    pagination.requested ? Treatment.countDocuments(filter) : null,
  ]);

  return {
    data,
    pagination: pagination.requested
      ? buildPagination(total, pagination.page, pagination.limit)
      : undefined,
  };
};

const updateTreatment = async (currentUser, id, data) => {
  const treatment = await Treatment.findOne({
    _id: id,
    franchiseId: getFranchiseId(currentUser),
  });

  if (!treatment) {
    throw new Error("Treatment not found");
  }

  if (data.status) {
    // If transitioning from RECOMMENDED to something else, and sessions are not created, create them
    if (treatment.status === "RECOMMENDED" && data.status !== "RECOMMENDED" && treatment.sessions.length === 0) {
      const totalSessions = data.totalSessions || treatment.totalSessions;
      if (totalSessions > 0) {
        treatment.sessions = Array.from({ length: totalSessions }, (_, index) => ({
          sessionNo: index + 1,
        }));
      }
    }
    treatment.status = data.status;
  }

  if (data.notes !== undefined) treatment.notes = data.notes;
  if (data.pricePerSession !== undefined) treatment.pricePerSession = data.pricePerSession;
  
  if (data.totalSessions !== undefined) {
    const newTotal = Number(data.totalSessions);
    if (newTotal !== treatment.totalSessions) {
      treatment.totalSessions = newTotal;
      // Re-generate sessions if status is not RECOMMENDED
      if (treatment.status !== "RECOMMENDED") {
        // If we have existing sessions, we might want to preserve them, 
        // but for simplicity here we just re-create if it's a change.
        // Better: add/remove sessions.
        const currentSessions = treatment.sessions.length;
        if (newTotal > currentSessions) {
          for (let i = currentSessions; i < newTotal; i++) {
            treatment.sessions.push({ sessionNo: i + 1 });
          }
        } else if (newTotal < currentSessions) {
          treatment.sessions = treatment.sessions.slice(0, newTotal);
        }
      }
    }
  }

  if (data.payment) {
    treatment.payments.push({
      ...data.payment,
      receivedBy: currentUser._id,
      date: new Date()
    });
  }

  // Recalculate billing
  treatment.billing = calculateBilling({
    pricePerSession: treatment.pricePerSession,
    totalSessions: treatment.totalSessions,
    payments: treatment.payments,
    billing: {
      ...treatment.billing.toObject(),
      ...(data.billing || {})
    }
  });

  await treatment.save();
  return treatment;
};

const updateSession = async (currentUser, treatmentId, sessionId, data) => {
  const treatment = await Treatment.findOne({
    _id: treatmentId,
    franchiseId: getFranchiseId(currentUser),
  });

  if (!treatment) {
    throw new Error("Treatment not found");
  }

  const session = treatment.sessions.id(sessionId);
  if (!session) {
    throw new Error("Treatment session not found");
  }

  if (data.status) session.status = data.status;
  if (data.scheduledAt !== undefined) session.scheduledAt = data.scheduledAt;
  if (data.notes !== undefined) session.notes = data.notes;
  if (data.templateId !== undefined) session.templateId = data.templateId;
  if (data.observations !== undefined) session.observations = data.observations;

  if (data.status === "COMPLETED") {
    session.completedAt = new Date();
    session.performedBy = currentUser._id;
  }

  if (data.payment) {
    treatment.payments.push({
      ...data.payment,
      receivedBy: currentUser._id,
      date: new Date(),
      notes: data.payment.notes || `Payment for Session #${session.sessionNo}`
    });
  }

  // Recalculate billing
  treatment.billing = calculateBilling({
    pricePerSession: treatment.pricePerSession,
    totalSessions: treatment.totalSessions,
    payments: treatment.payments,
    billing: treatment.billing
  });

  const completedCount = treatment.sessions.filter(
    (item) => item.status === "COMPLETED"
  ).length;
  
  treatment.status =
    completedCount === treatment.sessions.length
      ? "COMPLETED"
      : completedCount > 0
        ? "IN_PROGRESS"
        : treatment.status;

  await treatment.save();
  return treatment;
};

const getTreatment = async (currentUser, id) => {
  const treatment = await Treatment.findOne({
    _id: id,
    ...getReadScope(currentUser),
  })
    .populate("patientId", "uhid firstName middleName lastName mobile age gender")
    .populate("doctorId", "fullName digitalSignature")
    .populate("diagnosisId", "condition")
    .populate("sessions.performedBy", "fullName");

  if (!treatment) {
    throw new Error("Treatment not found");
  }

  return treatment;
};

module.exports = {
  createTreatment,
  createFromDiagnosis,
  getTreatments,
  getTreatment,
  updateTreatment,
  updateSession,
};
