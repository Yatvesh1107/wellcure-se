const mongoose = require("mongoose");

const supplierSchema =
  new mongoose.Schema(
    {
      supplierName: {
        type: String,
        required: true,
        trim: true,
      },

      contactPerson: {
        type: String,
        trim: true,
      },

      mobile: {
        type: String,
        required: true,
      },

      email: {
        type: String,
        lowercase: true,
      },

      gstNumber: {
        type: String,
      },

      address: {
        type: String,
      },

      city: {
        type: String,
      },

      state: {
        type: String,
      },

      pincode: {
        type: String,
      },

      notes: {
        type: String,
      },

      franchiseId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      createdBy: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
      },

      isActive: {
        type: Boolean,
        default: true,
      },
    },
    {
      timestamps: true,
    }
  );

module.exports = mongoose.model(
  "Supplier",
  supplierSchema
);