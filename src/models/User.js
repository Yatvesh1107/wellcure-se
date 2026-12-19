const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    mobile: {
      type: String,
      required: true,
      unique: true,
    },

    email: {
      type: String,
      lowercase: true,
      unique: true,
      sparse: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: [
        "SUPER_ADMIN",
        "ADMIN",
        "FRANCHISE",
        "DOCTOR",
        "INVENTORY_MANAGER",
        "RECEPTIONIST",
        "TREATMENT_MANAGER",
      ],
      required: true,
    },

    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    franchiseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    permissions: {
      type: [String],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Franchise Hospital Branding
    hospitalName: {
      type: String,
      trim: true,
    },
    hospitalLogo: {
      type: String, // URL or base64
    },
    hospitalAddress: {
      type: String,
      trim: true,
    },
    hospitalContact: {
      type: String,
      trim: true,
    },
    hospitalEmail: {
      type: String,
      trim: true,
    },
    hospitalWebsite: {
      type: String,
      trim: true,
    },
    headerText: {
      type: String,
    },
    footerText: {
      type: String,
    },

    digitalSignature: {
      type: String, // base64 encoded signature image
      default: null,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Drives every role-scoped lookup, which would otherwise collection-scan the
// whole user table (admin dashboard, franchise scoping).
userSchema.index({ role: 1 });

module.exports = mongoose.model("User", userSchema);
