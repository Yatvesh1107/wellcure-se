const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    seriesId: { type: mongoose.Schema.Types.ObjectId, ref: "TrainingSeries", required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    videoUrl: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    order: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

schema.index({ seriesId: 1, order: 1 });

module.exports = mongoose.model("TrainingVideo", schema);
