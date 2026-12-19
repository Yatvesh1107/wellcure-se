const mongoose = require("mongoose");

const diagnosisSchema =
  new mongoose.Schema(
    {
      patientId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true,
      },

      doctorId: {
        type:
          mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },

      consultationType: {
        type: String,
        default: "General",
      },

      typeFields: {
        type: Map,
        of: String,
        default: {},
      },

      chiefComplaint: String,

      symptoms: [String],

      diagnosis: String,

      observation: String,

      bp: String,

      pulse: String,

      temperature: String,

      weight: String,

      advice: String,

      followUpDate: Date,

      prescription: [
        {
          itemId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "InventoryItem",
          },
          medicine: String,
          dosage: String,
          frequency: String,
          duration: String,
          quantity: {
            type: Number,
            min: 1,
          },
        },
      ],

      recommendedTreatments: [
        {
          treatmentType: {
            type: String,
            required: true,
          },
          packageName: String,
          sessions: {
            type: Number,
            default: 1,
            min: 1,
          },
          price: {
            type: Number,
            default: 0,
            min: 0,
          },
          notes: String,
        },
      ],
    },
    {
      timestamps: true,
    }
  );

diagnosisSchema.index({ patientId: 1, createdAt: -1 });
diagnosisSchema.index({ doctorId: 1, createdAt: -1 });

module.exports =
  mongoose.model(
    "Diagnosis",
    diagnosisSchema
  );
