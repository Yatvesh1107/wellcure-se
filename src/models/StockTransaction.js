const mongoose = require("mongoose");

const schema =
  new mongoose.Schema(
    {
      itemId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref:
          "InventoryItem",
      },

      type: {
        type: String,
        enum: [
          "STOCK_IN",
          "STOCK_OUT",
          "SALE",
          "PURCHASE"
        ]
      },

      quantity: Number,

      previousStock: Number,

      afterStock: Number,

      remarks: String,

      franchiseId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User"
      },

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    },
    {
      timestamps: true
    }
  );

schema.index({ franchiseId: 1, createdAt: -1 });
schema.index({ franchiseId: 1, type: 1, createdAt: -1 });

module.exports =
  mongoose.model(
    "StockTransaction",
    schema
  );
