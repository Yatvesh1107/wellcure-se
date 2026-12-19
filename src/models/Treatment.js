const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    sessionNo: Number,
    scheduledAt: Date,
    completedAt: Date,
    status: {
      type: String,
      enum: ["PENDING", "SCHEDULED", "COMPLETED", "CANCELLED"],
      default: "PENDING",
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SessionTemplate",
    },
    observations: [
      {
        key: String,
        value: String,
      },
    ],
    notes: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { _id: true }
);

const treatmentSchema = new mongoose.Schema(
  {
    treatmentNo: {
      type: String,
      required: true,
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    diagnosisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Diagnosis",
    },
    treatmentType: {
      type: String,
      required: true,
      trim: true,
    },
    packageName: String,
    notes: String,
    status: {
      type: String,
      enum: ["RECOMMENDED", "IN_PROGRESS", "COMPLETED", "CANCELLED"],
      default: "RECOMMENDED",
    },
    pricePerSession: {
      type: Number,
      default: 0,
    },
    totalSessions: {
      type: Number,
      default: 0,
    },
    sessions: [sessionSchema],
    payments: [
      {
        amount: { type: Number, required: true },
        date: { type: Date, default: Date.now },
        paymentMode: {
          type: String,
          enum: ["CASH", "CARD", "UPI", "BANK_TRANSFER", "OTHER"],
          default: "CASH",
        },
        transactionId: String,
        notes: String,
        receivedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
      },
    ],
    billing: {
      subtotal: { type: Number, default: 0, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      tax: { type: Number, default: 0, min: 0 },
      total: { type: Number, default: 0, min: 0 },
      paid: { type: Number, default: 0, min: 0 },
      balance: { type: Number, default: 0, min: 0 },
      paymentStatus: {
        type: String,
        enum: ["UNPAID", "PARTIAL", "PAID"],
        default: "UNPAID",
      },
      paymentMode: {
        type: String,
        enum: ["CASH", "CARD", "UPI", "BANK_TRANSFER", "OTHER", ""],
        default: "",
      },
    },
    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

treatmentSchema.index({ franchiseId: 1, status: 1, createdAt: -1 });
treatmentSchema.index({ patientId: 1, createdAt: -1 });

module.exports = mongoose.model("Treatment", treatmentSchema);
