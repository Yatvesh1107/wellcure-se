const mongoose = require("mongoose");

const casepaperTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    treatmentType: {
      type: String,
      required: true,
    },
    blocks: {
      type: Array,
      default: [],
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    htmlContent: {
      type: String,
    },
    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CasepaperTemplate", casepaperTemplateSchema);
