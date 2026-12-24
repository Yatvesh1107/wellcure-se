// const Diagnosis =
//   require("../models/Diagnosis");

// const createDiagnosis =
//   async (
//     currentUser,
//     data
//   ) => {

//     if (
//       currentUser.role !==
//       "DOCTOR"
//     ) {
//       throw new Error(
//         "Only Doctor Can Create Diagnosis"
//       );
//     }

//     return await Diagnosis.create({
//       ...data,
//       doctorId:
//         currentUser._id,
//     });
//   };

// const getDiagnosisByPatient =
//   async (patientId) => {

//     return await Diagnosis.find({
//       patientId,
//     })
//       .populate(
//         "doctorId",
//         "fullName"
//       )
//       .sort({
//         createdAt: -1,
//       });
//   };

// module.exports = {
//   createDiagnosis,
//   getDiagnosisByPatient,
// };

const Diagnosis = require(
  "../models/Diagnosis"
);

const Patient = require(
  "../models/Patient"
);

const Visit = require(
  "../models/Visit"
);

const InventoryItem = require(
  "../models/InventoryItem"
);
const User = require("../models/User");
const Treatment = require("../models/Treatment");
const MedicineSale = require("../models/MedicineSale");
const treatmentService = require("./treatment.service");

/*
Attaches a per-diagnosis money breakdown to plain (lean) diagnosis objects.

  consultation - Visit.consultationFee. Visit has no diagnosisId, so it is
                 matched to the diagnosis on patient + doctor, taking the
                 visit closest in time (within MATCH_WINDOW_MS).
  treatment    - sum of Treatment.billing.paid (linked by diagnosisId).
  medicine     - sum of MedicineSale.totalAmount (linked by diagnosisId).
*/
const VISIT_MATCH_WINDOW_MS = 12 * 60 * 60 * 1000; // 12 hours

const attachAmounts = async (diagnoses) => {
  if (!Array.isArray(diagnoses) || diagnoses.length === 0) return;

  const diagnosisIds = diagnoses.map((d) => d._id);

  const [treatments, sales, visits] = await Promise.all([
    Treatment.aggregate([
      { $match: { diagnosisId: { $in: diagnosisIds } } },
      {
        $group: {
          _id: "$diagnosisId",
          total: { $sum: { $ifNull: ["$billing.paid", 0] } },
        },
      },
    ]),
    MedicineSale.aggregate([
      { $match: { diagnosisId: { $in: diagnosisIds } } },
      {
        $group: {
          _id: "$diagnosisId",
          total: { $sum: { $ifNull: ["$totalAmount", 0] } },
        },
      },
    ]),
    Visit.find({
      patientId: diagnoses[0].patientId,
    }).select(
      "doctorId visitDate casePaperFee consultationFee medicineFee discount totalAmount paidAmount balanceDue status"
    ),
  ]);

  const treatmentById = new Map(
    treatments.map((t) => [String(t._id), t.total])
  );
  const medicineById = new Map(sales.map((s) => [String(s._id), s.total]));

  const visitsByDoctor = new Map();
  visits.forEach((v) => {
    const key = String(v.doctorId);
    if (!visitsByDoctor.has(key)) visitsByDoctor.set(key, []);
    visitsByDoctor.get(key).push(v);
  });

  diagnoses.forEach((d) => {
    const id = String(d._id);
    const treatment = treatmentById.get(id) || 0;
    const medicineSaleTotal = medicineById.get(id) || 0;

    // doctorId is populated on diagnoses, so it is an object here.
    const doctorId = String(d.doctorId?._id || d.doctorId || "");

    // Closest visit for the same doctor, ignoring cancelled visits.
    const candidates = (visitsByDoctor.get(doctorId) || []).filter(
      (v) => v.status !== "CANCELLED"
    );

    let best = null;
    if (candidates.length > 0 && d.createdAt) {
      const target = new Date(d.createdAt).getTime();
      let bestDiff = Infinity;

      candidates.forEach((v) => {
        const at = new Date(v.visitDate || v.createdAt).getTime();
        const diff = Math.abs(target - at);
        if (diff < bestDiff && diff <= VISIT_MATCH_WINDOW_MS) {
          bestDiff = diff;
          best = v;
        }
      });
    }

    const casePaper = best ? Number(best.casePaperFee) || 0 : 0;
    const consultation = best ? Number(best.consultationFee) || 0 : 0;
    const visitMedicine = best ? Number(best.medicineFee) || 0 : 0;
    const discount = best ? Number(best.discount) || 0 : 0;
    const medicine = visitMedicine + medicineSaleTotal;

    const visitNetTotal = Math.max(0, casePaper + consultation + visitMedicine - discount);
    const total = Math.max(0, casePaper + consultation + medicine + treatment - discount);
    const visitPaid = best
      ? Number(best.paidAmount ?? visitNetTotal) || 0
      : 0;
    const visitBalance = Math.max(0, visitNetTotal - visitPaid);
    const paid = Math.max(0, visitPaid + treatment + medicineSaleTotal);
    const balanceDue = Math.max(0, total - paid);

    d.amount = {
      visitId: best ? best._id : null,
      casePaper,
      consultation,
      medicine,
      treatment,
      discount,
      total,
      paid,
      balanceDue,
      visitPaid,
      visitBalance,
    };
  });
};

/*
Create Diagnosis
*/

const createDiagnosis = async (
  currentUser,
  data
) => {

  if (
    currentUser.role !== "DOCTOR"
  ) {
    throw new Error(
      "Only Doctor Can Create Diagnosis"
    );
  }

  const patient =
    await Patient.findById(
      data.patientId
    );

  if (!patient) {
    throw new Error(
      "Patient Not Found"
    );
  }

  // Check if patient is assigned to this doctor
  const currentDoctorId = currentUser._id.toString();
  if (
    !patient.assignedDoctorIds.some(
      (id) => id.toString() === currentDoctorId
    )
  ) {
    throw new Error(
      "Patient Not Assigned To You"
    );
  }

  const prescription = Array.isArray(data.prescription)
    ? data.prescription
    : [];
  const inventoryIds = prescription
    .map((item) => item.itemId)
    .filter(Boolean);
  const franchiseId = currentUser.franchiseId;
  const inventoryItems = inventoryIds.length
    ? await InventoryItem.find({
        _id: { $in: inventoryIds },
        franchiseId,
        isActive: true,
      }).select("itemName")
    : [];

  if (inventoryItems.length !== new Set(inventoryIds.map(String)).size) {
    throw new Error("One or more prescribed medicines are unavailable");
  }

  const inventoryById = new Map(
    inventoryItems.map((item) => [String(item._id), item])
  );
  const normalizedPrescription = prescription.map((item) => ({
    ...item,
    medicine: item.itemId
      ? inventoryById.get(String(item.itemId)).itemName
      : item.medicine,
  }));

  const diagnosis =
    await Diagnosis.create({
      ...data,
      consultationType: data.consultationType || "General",
      prescription: normalizedPrescription,
      doctorId:
        currentUser._id,
    });

  // Save consultation type on patient record for future visits
  if (data.consultationType && data.consultationType !== "General") {
    await Patient.findByIdAndUpdate(data.patientId, { consultationType: data.consultationType });
  }

  if (normalizedPrescription.length || data.recommendedTreatments?.length) {
    await treatmentService.createFromDiagnosis(
      currentUser,
      diagnosis,
      data.recommendedTreatments || []
    );
  }

  // Mark today's visit as completed and record consultation/medicine fees
  let targetVisit = null;
  if (data.visitId) {
    targetVisit = await Visit.findById(data.visitId);
  } else {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    targetVisit = await Visit.findOne({
      patientId: data.patientId,
      doctorId: currentUser._id,
      visitDate: { $gte: startOfDay, $lte: endOfDay },
      status: "WAITING",
    });
  }

  if (targetVisit) {
    targetVisit.status = "COMPLETED";

    const cb = data.consultationBilling;
    if (cb && typeof cb === "object") {
      const casePaperFee = Math.max(0, Number(targetVisit.casePaperFee) || 0);
      const consultationFee = Math.max(0, Number(cb.consultationFee) || 0);
      const medicineFee = Math.max(0, Number(cb.medicineFee) || 0);
      const discount = Math.max(0, Number(targetVisit.discount || 0) + (Number(cb.discount) || 0));
      const totalAmount = Math.max(0, casePaperFee + consultationFee + medicineFee - discount);
      const previouslyPaid = Math.max(0, Number(targetVisit.paidAmount) || 0);
      const paidNow = Math.max(0, Number(cb.paidNow) || 0);
      const paidAmount = Math.min(totalAmount, previouslyPaid + paidNow);
      const balanceDue = Math.max(0, totalAmount - paidAmount);

      targetVisit.consultationFee = consultationFee;
      targetVisit.medicineFee = medicineFee;
      targetVisit.discount = discount;
      targetVisit.totalAmount = totalAmount;
      targetVisit.paidAmount = paidAmount;
      targetVisit.balanceDue = balanceDue;
      targetVisit.paymentStatus =
        totalAmount === 0 || balanceDue === 0
          ? "PAID"
          : paidAmount > 0
          ? "PARTIAL"
          : "PENDING";
      if (cb.paymentMode) targetVisit.paymentMode = cb.paymentMode;
    }

    await targetVisit.save();
  }

  return diagnosis;
};

/*
Get Diagnosis By Patient
*/

const getDiagnosisByPatient =
  async (
    currentUser,
    patientId
  ) => {

    const patient =
      await Patient.findById(
        patientId
      );

    if (!patient) {
      throw new Error(
        "Patient Not Found"
      );
    }

    /*
    Access Control
    ADMIN / SUPER_ADMIN have network-wide read access to every patient record.
    */

    const networkRole = ["SUPER_ADMIN", "ADMIN"].includes(
      currentUser.role
    );

    if (!networkRole) {
      const franchiseId = currentUser.franchiseId || currentUser._id;

      // Franchise check
      if (
        patient.franchiseId?.toString() !== franchiseId.toString()
      ) {
        throw new Error("Access Denied: Patient belongs to another franchise");
      }

      // Doctor specific check: must be assigned to the patient
      if (currentUser.role === "DOCTOR") {
        const currentDoctorId = currentUser._id.toString();
        if (
          !patient.assignedDoctorIds.some(
            (id) => id.toString() === currentDoctorId
          )
        ) {
          throw new Error(
            "Access Denied: You are not assigned to this patient"
          );
        }
      }
    }

    /*
    lean() is required so the computed `amount` block below survives
    toJSON() and actually reaches the API response.
    */
    const diagnoses = await Diagnosis.find({
      patientId,
    })
      .populate(
        "prescription.itemId",
        "itemName companyName unit currentStock sellingPrice"
      )
      .populate(
        "doctorId",
        "fullName email mobile digitalSignature"
      )
      .sort({
        createdAt: -1,
      })
      .lean();

    await attachAmounts(diagnoses);

    return diagnoses;
  };

/*
Get Upcoming Follow-ups
*/

const getUpcomingFollowups = async (currentUser) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const match = {
    followUpDate: { $gte: today },
  };

  if (!["SUPER_ADMIN", "ADMIN"].includes(currentUser.role)) {
    const franchiseId = currentUser.franchiseId || currentUser._id;
    const franchisePatients = await Patient.find({
      franchiseId,
    }).select("_id");
    const patientIds = franchisePatients.map((p) => p._id);
    match.patientId = { $in: patientIds };
  }
  /*
  lean() is required: computed fields added to a hydrated Mongoose document
  are dropped by toJSON() and would never reach the API response.
  */
  const followups = await Diagnosis.find(match)
    .populate(
      "patientId",
      "firstName middleName lastName mobile uhid gender age franchiseId"
    )
    .populate("doctorId", "fullName")
    .sort({ followUpDate: 1 })
    .limit(50)
    .lean();

  /*
  Resolve franchise names in a single extra query. A nested populate
  ("patientId.franchiseId") silently leaves the raw ObjectId in place on
  Mongoose 9, so the names are stitched on here instead.
  */
  const franchiseIds = [
    ...new Set(
      followups
        .map((f) => f.patientId?.franchiseId)
        .filter(Boolean)
        .map((id) => String(id))
    ),
  ];

  if (franchiseIds.length > 0) {
    const franchises = await User.find({
      _id: { $in: franchiseIds },
    })
      .select("_id fullName")
      .lean();

    const nameById = new Map(
      franchises.map((f) => [String(f._id), f.fullName])
    );

    followups.forEach((f) => {
      if (!f.patientId?.franchiseId) return;
      f.patientId.franchiseName =
        nameById.get(String(f.patientId.franchiseId)) || null;
    });
  }

  return followups;
};

module.exports = {
  createDiagnosis,
  getDiagnosisByPatient,
  getUpcomingFollowups,
};
