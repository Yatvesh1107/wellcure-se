const Patient = require(
  "../models/Patient"
);
const Diagnosis = require("../models/Diagnosis");
const Visit = require("../models/Visit");
const Treatment = require("../models/Treatment");
const Report = require("../models/Report");
const MedicineSale = require("../models/MedicineSale");

const {
  getPagination,
  buildPagination,
  escapeRegex,
} = require("../utils/pagination");

/*
Generate UHID
*/

const generateUHID = async () => {

  const lastPatient =
    await Patient.findOne({
      uhid: {
        $exists: true,
        $ne: null
      }
    })
      .sort({
        createdAt: -1
      });

  if (
    !lastPatient ||
    !lastPatient.uhid
  ) {
    return "AYU000001";
  }

  const match =
    lastPatient.uhid.match(
      /^AYU(\d+)$/
    );

  if (!match) {
    return "AYU000001";
  }

  const lastNumber =
    Number(match[1]);

  return `AYU${String(
    lastNumber + 1
  ).padStart(6, "0")}`;
};

/*
Create Patient
*/

const createPatient = async (
  currentUser,
  data
) => {

  const {
    mobile,
    assignedDoctorIds
  } = data;

  // const existingPatient =
  //   await Patient.findOne({
  //     mobile
  //   });

  // if (existingPatient) {
  //   throw new Error(
  //     "Patient already exists with this mobile number"
  //   );
  // }
  const franchiseFilter =
    currentUser.franchiseId || currentUser._id;

  const existingPatient =
    await Patient.findOne({
      mobile,
      franchiseId: franchiseFilter,
    });

  const doctorIds =
    Array.isArray(assignedDoctorIds)
      ? assignedDoctorIds
      : [];

  const assignCurrentDoctor =
    currentUser.role === "DOCTOR" &&
    !doctorIds.some(
      (id) =>
        id &&
        id.toString() ===
          currentUser._id.toString()
    );

  if (assignCurrentDoctor) {
    doctorIds.push(currentUser._id);
  }

  if (existingPatient) {
    if (assignCurrentDoctor) {
      await Patient.findByIdAndUpdate(
        existingPatient._id,
        {
          $addToSet: {
            assignedDoctorIds:
              currentUser._id,
          },
        }
      );
    }

    return {
      existingPatient,
      isExisting: true,
    };
  }

  const uhid =
    await generateUHID();

  const patient =
    await Patient.create({
      ...data,

      uhid,

      assignedDoctorIds: doctorIds,

      franchiseId:
        currentUser.franchiseId ||
        currentUser._id,

      createdBy:
        currentUser._id,
    });

  return patient;
};

/*
Get Patients
*/

const NETWORK_ROLES = ["SUPER_ADMIN", "ADMIN"];

const isNetworkRole = (currentUser) =>
  NETWORK_ROLES.includes(currentUser.role);

const getPatientScope = (currentUser) => {
  if (currentUser.role === "DOCTOR") {
    return { assignedDoctorIds: currentUser._id };
  }

  if (currentUser.role === "FRANCHISE") {
    return { franchiseId: currentUser._id };
  }

  if (
    ["RECEPTIONIST", "INVENTORY_MANAGER"].includes(
      currentUser.role
    )
  ) {
    return { franchiseId: currentUser.franchiseId };
  }

  return {};
};

const getPatients = async (currentUser, query = {}) => {
  const filter = getPatientScope(currentUser);
  const search = query.search?.trim();

  /*
  Franchise filter is only honoured for network roles so a franchise or
  staff member can never read another branch's patients.
  */
  if (query.franchiseId && isNetworkRole(currentUser)) {
    filter.franchiseId = query.franchiseId;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { firstName: regex },
      { middleName: regex },
      { lastName: regex },
      { mobile: regex },
      { email: regex },
      { uhid: regex },
    ];
  }

  const pagination = getPagination(query);
  let patientQuery = Patient.find(filter)
    .populate(
      "assignedDoctorIds",
      "fullName email mobile"
    )
    .populate(
      "franchiseId",
      "fullName"
    )
    .sort({
      createdAt: -1,
    });

  let patients;
  let total;

  if (!pagination.requested) {
    patients = await patientQuery;
    total = patients.length;
  } else {
    [patients, total] = await Promise.all([
      patientQuery.skip(pagination.skip).limit(pagination.limit),
      Patient.countDocuments(filter),
    ]);
  }

  // Add diagnosis count to each patient
  const patientIds = patients.map(p => p._id);
  const diagnosisCounts = await Diagnosis.aggregate([
    { $match: { patientId: { $in: patientIds } } },
    { $group: { _id: "$patientId", count: { $sum: 1 } } }
  ]);

  const countMap = {};
  diagnosisCounts.forEach(item => {
    countMap[item._id.toString()] = item.count;
  });

  const data = patients.map(p => {
    const doc = p.toObject();
    doc.diagnosisCount = countMap[p._id.toString()] || 0;
    return doc;
  });

  return {
    data,
    pagination: pagination.requested ? buildPagination(
      total,
      pagination.page,
      pagination.limit
    ) : undefined,
  };
};




const searchPatient = async (
  currentUser,
  search
) => {

  const query = {
    $or: [
      {
        firstName: {
          $regex: search,
          $options: "i",
        },
      },
      {
        lastName: {
          $regex: search,
          $options: "i",
        },
      },
      {
        mobile: {
          $regex: search,
          $options: "i",
        },
      },
      {
        uhid: {
          $regex: search,
          $options: "i",
        },
      },
    ],
  };

  if (
    currentUser.role ===
    "RECEPTIONIST"
  ) {
    query.franchiseId =
      currentUser.franchiseId;
  }

  return Patient.find(query)
    .limit(20)
    .sort({
      createdAt: -1,
    });
    };

  // Only these fields may be changed by a receptionist/admin.
  const EDITABLE_FIELDS = [
    "firstName",
    "lastName",
    "gender",
    "age",
    "mobile",
    "email",
    "address",
    "bloodGroup"
  ];

  const updatePatient = async (currentUser, id, data) => {
    const patient = await Patient.findById(id);
    if (!patient) throw new Error("Patient not found");

    // Admins (no franchiseId) may edit any patient. Everyone else is
    // restricted to their own franchise.
    if (!NETWORK_ROLES.includes(currentUser.role)) {
      const scope = currentUser.franchiseId || currentUser._id;
      if (String(patient.franchiseId) !== String(scope)) {
        throw new Error("You are not allowed to edit this patient");
      }
    }

    // Allowlist so franchiseId/uhid/createdBy can never be tampered with.
    const update = {};
    EDITABLE_FIELDS.forEach((field) => {
      if (data[field] !== undefined) update[field] = data[field];
    });

    return await Patient.findByIdAndUpdate(id, update, { new: true });
  };

  const deletePatient = async (currentUser, id) => {
    const patient = await Patient.findById(id);
    if (!patient) throw new Error("Patient not found");

    if (!NETWORK_ROLES.includes(currentUser.role)) {
      throw new Error("You are not allowed to delete this patient");
    }

    await Promise.all([
      Diagnosis.deleteMany({ patientId: id }),
      Visit.deleteMany({ patientId: id }),
      Treatment.deleteMany({ patientId: id }),
      Report.deleteMany({ patientId: id }),
      MedicineSale.deleteMany({ patientId: id }),
    ]);

    await Patient.findByIdAndDelete(id);
    return patient;
  };

    module.exports = {
    createPatient,
    getPatients,
    searchPatient,
    updatePatient,
    deletePatient,
    };
