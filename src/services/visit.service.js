
const Visit = require("../models/Visit");
const Patient = require("../models/Patient");

const createVisit = async (currentUser, data) => {
  let { patientId, doctorId, remarks, consultationType, consultationFee, paymentMode } = data;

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

  const visit = await Visit.create({
    patientId,
    doctorId,
    remarks,
    consultationType: consultationType || "",
    consultationFee: Number(consultationFee) || 0,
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

  const updatedVisit = await Visit.findByIdAndUpdate(visitId, data, {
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
