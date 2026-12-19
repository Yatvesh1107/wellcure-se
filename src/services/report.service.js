const Report = require("../models/Report");
const Patient = require("../models/Patient");

const NETWORK_ROLES = ["SUPER_ADMIN", "ADMIN"];

const resolveFranchiseId = (currentUser) =>
  currentUser.franchiseId || currentUser._id;

const uploadReport = async (currentUser, data) => {
  const franchiseId = resolveFranchiseId(currentUser);

  const report = await Report.create({
    ...data,
    franchiseId,
    uploadedBy: currentUser._id,
  });

  return report;
};

const getReportsByPatient = async (currentUser, patientId) => {
  if (!NETWORK_ROLES.includes(currentUser.role)) {
    const patient = await Patient.findById(patientId).select("franchiseId");

    if (!patient) {
      throw new Error("Patient Not Found");
    }

    if (
      !patient.franchiseId ||
      patient.franchiseId.toString() !== resolveFranchiseId(currentUser).toString()
    ) {
      throw new Error("Access Denied: Patient belongs to another franchise");
    }
  }

  return await Report.find({ patientId })
    .populate("diagnosisId", "diagnosis createdAt")
    .sort({ createdAt: -1 });
};

const deleteReport = async (currentUser, reportId) => {
  const filter = { _id: reportId };

  if (!NETWORK_ROLES.includes(currentUser.role)) {
    filter.franchiseId = resolveFranchiseId(currentUser);
  }

  const report = await Report.findOneAndDelete(filter);

  if (!report) {
    throw new Error("Report not found or access denied");
  }

  return report;
};

module.exports = {
  uploadReport,
  getReportsByPatient,
  deleteReport,
};
