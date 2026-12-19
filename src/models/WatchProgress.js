const mongoose = require("mongoose");

const schema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    videoId: { type: mongoose.Schema.Types.ObjectId, ref: "TrainingVideo", required: true },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

schema.index({ userId: 1, videoId: 1 }, { unique: true });

module.exports = mongoose.model("WatchProgress", schema);
