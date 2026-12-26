require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const TreatmentMaster = require("../models/TreatmentMaster");

const DEFAULT_TREATMENTS = [
  "Chemical Peel",
  "Mesotherapy",
  "Customise Therapy",
  "Hydra Facial Therapy",
  "PRP Treatment",
  "GFC Treatment",
  "PRP + Microneedling",
  "GFC + Microneedling",
  "Radiocautery Treatment",
  "LHR Treatment (Laser Hair Reduction)",
  "RF Treatment",
  "Medifacials",
  "Hair fall",
  "Dandruff",
  "Alopecia areata",
  "Fungal infection",
  "Psoriasis",
  "Allergic dermatitis",
  "Melasma",
  "Acne",
  "Acne marks",
  "Pigmentation",
];

const seedTreatments = async () => {
  await connectDB();

  let createdCount = 0;
  let skippedCount = 0;

  for (const name of DEFAULT_TREATMENTS) {
    const existing = await TreatmentMaster.findOne({
      franchiseId: null,
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
    });

    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        await existing.save();
      }
      skippedCount++;
      continue;
    }

    await TreatmentMaster.create({
      name,
      basePrice: 0,
      franchiseId: null,
      isActive: true,
    });
    createdCount++;
  }

  console.log(`Treatments seeded: ${createdCount} created, ${skippedCount} already existed.`);
  await mongoose.disconnect();
};

seedTreatments().catch((err) => {
  console.error("Failed to seed treatments:", err);
  process.exit(1);
});
