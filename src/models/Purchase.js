const mongoose = require("mongoose");

const purchaseSchema = new mongoose.Schema(
  {
    purchaseNo: {
      type: String,
      unique: true,
      required: true,
    },

    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
    },

    supplierName: {
      type: String,
      trim: true,
      default: "",
    },

    invoiceNo: {
      type: String,
      trim: true,
      default: "",
    },

    totalAmount: {
      type: Number,
      default: 0,
    },

    advanceAmount: {
      type: Number,
      default: 0,
    },

    paymentStatus: {
      type: String,
      enum: ["PAID", "PENDING", "PARTIAL"],
      default: "PENDING",
    },

    paymentDate: {
      type: Date,
    },

    billFile: {
      type: String,
      default: "",
    },

    billFileName: {
      type: String,
      default: "",
    },

    remarks: {
      type: String,
      trim: true,
      default: "",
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
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Purchase", purchaseSchema);
