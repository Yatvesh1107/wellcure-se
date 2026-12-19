const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    saleNo: {
      type: String,
      unique: true,
      required: true,
    },

    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Patient",
      required: true,
    },

    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    diagnosisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Diagnosis",
    },

    totalAmount: {
      type: Number,
      default: 0,
    },

    paymentMode: {
      type: String,
      enum: ["CASH", "CARD", "UPI", "BANK_TRANSFER", "OTHER", ""],
      default: "CASH",
    },

    paymentStatus: {
      type: String,
      enum: ["PAID", "PENDING", "REFUNDED"],
      default: "PAID",
    },

    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    }
  },
  {
    timestamps: true,
  }
);

schema.index({ franchiseId: 1, createdAt: -1 });
schema.index({ patientId: 1, createdAt: -1 });

module.exports =
  mongoose.model(
    "MedicineSale",
    schema
  );
