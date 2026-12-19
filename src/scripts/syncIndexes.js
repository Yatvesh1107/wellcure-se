/*
Creates the indexes declared on the Mongoose schemas.

Mongoose builds these automatically on boot, but on an existing database a
background index build can make the first requests slow. Run this explicitly to
build them ahead of time, and after adding or changing a `schema.index(...)`:

    npm run sync-indexes
*/

require("dotenv").config();

const mongoose = require("mongoose");

const connectDB = require("../config/db");

// Requiring the model files registers them with Mongoose.
const MODELS = [
  require("../models/User"),
  require("../models/Visit"),
  require("../models/Patient"),
  require("../models/MedicineSale"),
  require("../models/Treatment"),
  require("../models/InventoryItem"),
];

const run = async () => {
  await connectDB();

  for (const model of MODELS) {
    try {
      await model.syncIndexes();
      console.log(`- ${model.collection.name}: indexes synced`);
    } catch (error) {
      // A collection that has never been written to reports NamespaceNotFound;
      // its indexes materialise on the first insert.
      if (error.code === 26 || error.codeName === "NamespaceNotFound") {
        console.log(`- ${model.collection.name}: no collection yet, skipped`);
        continue;
      }
      throw error;
    }
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error("Index sync failed:", error.message);
  process.exit(1);
});
