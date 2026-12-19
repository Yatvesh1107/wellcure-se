const mongoose = require("mongoose");

const schema =
  new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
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
      }
    },
    {
      timestamps: true,
    }
  );

module.exports =
  mongoose.model(
    "InventoryCategory",
    schema
  );