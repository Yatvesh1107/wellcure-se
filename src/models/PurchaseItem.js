const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    purchaseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Purchase",
      required: true,
    },

    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryItem",
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
    },

    purchasePrice: {
      type: Number,
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    expiryDate: {
      type: Date,
      default: null,
    }
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.model(
    "PurchaseItem",
    schema
  );