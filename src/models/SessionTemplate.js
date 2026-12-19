const mongoose = require("mongoose");

const sessionTemplateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    treatmentType: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      default: "GENERAL",
      trim: true,
    },
    fields: [
      {
        key: { type: String, required: true },
        type: { 
          type: String, 
          enum: ["text", "number", "textarea", "checkbox", "select"], 
          default: "text" 
        },
        unit: String,
        options: [String], // Predefined values for searchable dropdown
        required: { type: Boolean, default: false }
      }
    ],
    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

sessionTemplateSchema.index({ franchiseId: 1, name: 1 });

module.exports = mongoose.model("SessionTemplate", sessionTemplateSchema);
