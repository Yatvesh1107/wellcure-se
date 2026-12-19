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
      required: true,
    },

    invoiceNo: String,

    totalAmount: {
      type: Number,
      default: 0,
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

module.exports =
  mongoose.model(
    "Purchase",
    purchaseSchema
  );