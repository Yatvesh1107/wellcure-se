const mongoose = require("mongoose");

const schema =
  new mongoose.Schema(
    {
      companyName: {
        type: String,
        trim: true,
        default: "",
      },

      itemName: {
        type: String,
        required: true,
        trim: true,
      },

      supplierName: {
        type: String,
        trim: true,
        default: "",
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

      mrp: {
        type: Number,
        default: 0,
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

      stockInDate: {
        type: Date,
      },

      expiryDate: {
        type: Date,
      },

      batches: [
        {
          quantity: {
            type: Number,
            default: 0,
          },
          expiryDate: {
            type: Date,
            default: null,
          },
          purchasePrice: {
            type: Number,
            default: 0,
          },
          purchaseNo: {
            type: String,
            default: "",
          },
          stockInDate: {
            type: Date,
            default: Date.now,
          },
        },
      ],

      billFile: {
        type: String,
        default: "",
      },

      billFileName: {
        type: String,
        default: "",
      },

      paymentStatus: {
        type: String,
        enum: ["PAID", "PENDING"],
        default: "PENDING",
      },

      paymentDate: {
        type: Date,
      },

      advanceAmount: {
        type: Number,
        default: 0,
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
