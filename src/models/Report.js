const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    diagnosisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Diagnosis",
    },
    reportName: {
      type: String,
      required: true,
    },
    fileData: {
      type: String, // Storing as Base64 for now as per project convention
      required: true,
    },
    fileType: {
      type: String,
    },
    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ patientId: 1, createdAt: -1 });
reportSchema.index({ diagnosisId: 1 });

module.exports = mongoose.model("Report", reportSchema);
