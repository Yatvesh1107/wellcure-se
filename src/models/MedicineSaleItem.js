const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    saleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicineSale",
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

    sellingPrice: {
      type: Number,
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    }
  },
  {
    timestamps: true,
  }
);

schema.index({ saleId: 1 });
schema.index({ itemId: 1, createdAt: -1 });

module.exports =
  mongoose.model(
    "MedicineSaleItem",
    schema
  );
