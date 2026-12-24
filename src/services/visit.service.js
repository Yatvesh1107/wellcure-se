
const Visit = require("../models/Visit");
const Patient = require("../models/Patient");

const buildBillingFields = (data = {}) => {
  const casePaperFee = Math.max(0, Number(data.casePaperFee) || 0);
  const consultationFee = Math.max(0, Number(data.consultationFee) || 0);
  const medicineFee = Math.max(0, Number(data.medicineFee) || 0);
  const discount = Math.max(0, Number(data.discount) || 0);
  const computedTotal = Math.max(0, casePaperFee + consultationFee + medicineFee - discount);
  const totalAmount =
    data.totalAmount !== undefined && data.totalAmount !== ""
      ? Math.max(0, Number(data.totalAmount) || 0)
      : computedTotal;

  const hasPaidInput = data.paidAmount !== undefined && data.paidAmount !== "" && data.paidAmount !== null;
  const rawPaid = hasPaidInput ? Number(data.paidAmount) || 0 : totalAmount;
  const paidAmount = Math.min(totalAmount, Math.max(0, rawPaid));
  const balanceDue = Math.max(0, totalAmount - paidAmount);

  const paymentStatus =
    totalAmount === 0 || balanceDue === 0
      ? "PAID"
      : paidAmount > 0
      ? "PARTIAL"
      : "PENDING";

  return {
    casePaperFee,
    consultationFee,
    medicineFee,
    discount,
    totalAmount,
    paidAmount,
    balanceDue,
    paymentStatus,
  };
};

const createVisit = async (currentUser, data) => {
  let { patientId, doctorId, remarks, consultationType, paymentMode } = data;

  if (currentUser.role === "DOCTOR") {
    doctorId = currentUser._id;
  }

  // Verify patient exists
  const patient = await Patient.findById(patientId);
  if (!patient) throw new Error("Patient Not Found");

  // Check if already in queue for this doctor today
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const existingVisit = await Visit.findOne({
    patientId,
    doctorId,
    visitDate: { $gte: startOfDay, $lte: endOfDay },
    status: "WAITING",
  });

  if (existingVisit) throw new Error("Patient is already in queue for this doctor");

  // Add doctor to patient's assigned list if not already there
  const doctorIdStr = doctorId.toString();
  if (
    !patient.assignedDoctorIds.some(
      (id) => id.toString() === doctorIdStr
    )
  ) {
    patient.assignedDoctorIds.push(doctorId);
    await patient.save();
  }

  // Generate Token Number for the day
  const visitCount = await Visit.countDocuments({
    doctorId,
    visitDate: { $gte: startOfDay, $lte: endOfDay },
  });

  const billing = buildBillingFields(data);

  const visit = await Visit.create({
    patientId,
    doctorId,
    remarks,
    consultationType: consultationType || "",
    ...billing,
    paymentMode: paymentMode || "",
    tokenNumber: visitCount + 1,
    franchiseId: currentUser.franchiseId || currentUser._id,
    createdBy: currentUser._id,
  });

  return visit;
};

const getTodayQueue = async (currentUser, queryDoctorId) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const filter = {
    visitDate: { $gte: startOfDay, $lte: endOfDay },
    status: "WAITING",
  };

  if (currentUser.role === "DOCTOR") {
    filter.doctorId = currentUser._id;
    const franchiseId = currentUser.franchiseId || currentUser._id;
    if (franchiseId) filter.franchiseId = franchiseId;
  } else if (["SUPER_ADMIN", "ADMIN"].includes(currentUser.role)) {
    if (queryDoctorId) filter.doctorId = queryDoctorId;
  } else {
    const franchiseId = currentUser.franchiseId || currentUser._id;
    if (franchiseId) filter.franchiseId = franchiseId;
    if (queryDoctorId) filter.doctorId = queryDoctorId;
  }

  return await Visit.find(filter)
    .populate("patientId", "uhid firstName lastName mobile gender age")
    .populate("doctorId", "fullName")
    .sort({ tokenNumber: 1 });
};

const updateVisitStatus = async (visitId, status) => {
  return await Visit.findByIdAndUpdate(visitId, { status }, { new: true });
};

const updateVisit = async (visitId, data) => {
  const visit = await Visit.findById(visitId);
  if (!visit) throw new Error("Visit Not Found");

  const payload = { ...data };
  delete payload.collectAmount;

  const billingKeys = [
    "casePaperFee",
    "consultationFee",
    "medicineFee",
    "discount",
    "totalAmount",
    "paidAmount",
    "collectAmount",
  ];
  if (billingKeys.some((key) => key in data)) {
    const basePaid =
      data.collectAmount !== undefined && data.collectAmount !== ""
        ? (Number(visit.paidAmount) || 0) + (Number(data.collectAmount) || 0)
        : data.paidAmount ?? visit.paidAmount;

    const merged = {
      casePaperFee: data.casePaperFee ?? visit.casePaperFee,
      consultationFee: data.consultationFee ?? visit.consultationFee,
      medicineFee: data.medicineFee ?? visit.medicineFee,
      discount: data.discount ?? visit.discount,
      totalAmount: data.totalAmount,
      paidAmount: basePaid,
    };
    Object.assign(payload, buildBillingFields(merged));
  }

  const updatedVisit = await Visit.findByIdAndUpdate(visitId, payload, {
    new: true,
  });

  // If doctor is changed, ensure new doctor is in patient's assigned list
  if (data.doctorId) {
    const patient = await Patient.findById(visit.patientId);
    if (patient) {
      const doctorIdStr = data.doctorId.toString();
      if (
        !patient.assignedDoctorIds.some(
          (id) => id.toString() === doctorIdStr
        )
      ) {
        patient.assignedDoctorIds.push(data.doctorId);
        await patient.save();
      }
    }
  }

  return updatedVisit;
};

module.exports = {
  createVisit,
  getTodayQueue,
  updateVisitStatus,
  updateVisit,
};
