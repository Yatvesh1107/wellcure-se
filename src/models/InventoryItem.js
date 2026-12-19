const mongoose = require("mongoose");

const schema =
  new mongoose.Schema(
    {
      itemCode: {
        type: String,
        unique: true,
        required: true,
        trim: true,
      },

      itemName: {
        type: String,
        required: true,
      },
      supplierId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Supplier"
},

      categoryId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref:
          "InventoryCategory",
      },

      unit: {
        type: String,
      },

      purchasePrice: {
        type: Number,
        default: 0,
      },

      sellingPrice: {
        type: Number,
        default: 0,
      },

      currentStock: {
        type: Number,
        default: 0,
      },

      minimumStock: {
        type: Number,
        default: 0,
      },
      
      expiryDate: {
        type: Date,
      },

      franchiseId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      bloodGroup: {
        type: String,
        enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", ""],
        default: "",
      },

      isActive: {
        type: Boolean,
        default: true,
      }
    },
    {
      timestamps: true,
    }
  );

schema.index({ franchiseId: 1, isActive: 1, itemName: 1 });
schema.index({ franchiseId: 1, currentStock: 1 });
schema.index({ expiryDate: 1 });

module.exports =
  mongoose.model(
    "InventoryItem",
    schema
  );
