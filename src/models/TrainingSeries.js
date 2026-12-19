const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    assignedRoles: [{ type: String, enum: ["FRANCHISE", "DOCTOR", "RECEPTIONIST", "INVENTORY_MANAGER"] }],
    order: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

schema.index({ status: 1, order: 1 });

module.exports = mongoose.model("TrainingSeries", schema);
