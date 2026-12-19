
const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
  {
    uhid: {
      type: String,
      unique: true,
      required: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    middleName: {
      type: String,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    gender: {
      type: String,
      enum: [
        "MALE",
        "FEMALE",
        "OTHER",
      ],
    },

    dob: Date,

    age: Number,

    mobile: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    address: String,

    city: String,

    state: String,

    pincode: String,

    bloodGroup: String,

    emergencyContact: String,

    referredBy: String,

    assignedDoctorIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    consultationType: {
      type: String,
      default: "General",
    },

    customFields: [
      {
        fieldName: String,
        fieldValue: String,
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

patientSchema.index({ franchiseId: 1, createdAt: -1 });
patientSchema.index({ assignedDoctorIds: 1, createdAt: -1 });
patientSchema.index({ franchiseId: 1, uhid: 1 });
patientSchema.index({ franchiseId: 1, mobile: 1 });

module.exports = mongoose.model(
  "Patient",
  patientSchema
);
