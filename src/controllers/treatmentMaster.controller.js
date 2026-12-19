const TreatmentMaster = require("../models/TreatmentMaster");
const User = require("../models/User");

const createTreatmentMaster = async (req, res) => {
  try {
    const { name, description, basePrice, notes } = req.body;
    let franchiseId = null;

    if (req.user.role === "FRANCHISE") {
      franchiseId = req.user._id;
    } else if (["DOCTOR", "RECEPTIONIST", "INVENTORY_MANAGER", "TREATMENT_MANAGER"].includes(req.user.role)) {
      franchiseId = req.user.franchiseId;
    }
    // For SUPER_ADMIN and ADMIN, franchiseId remains null (Global treatment)

    const treatmentMaster = await TreatmentMaster.create({
      name,
      description,
      basePrice,
      notes,
      franchiseId,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, data: treatmentMaster });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTreatmentMasters = async (req, res) => {
  try {
    let query = { isActive: true };

    if (req.user.role === "FRANCHISE") {
      query.$or = [{ franchiseId: req.user._id }, { franchiseId: null }];
      let permissions = req.user.permissions || [];
      if (permissions.length > 0) {
        query.name = { $in: permissions };
      }
    } else if (["DOCTOR", "RECEPTIONIST", "INVENTORY_MANAGER", "TREATMENT_MANAGER"].includes(req.user.role)) {
      query.$or = [{ franchiseId: req.user.franchiseId }, { franchiseId: null }];
      let permissions = [];
      if (req.user.franchiseId) {
        const franchise = await User.findById(req.user.franchiseId).select("permissions");
        if (franchise) {
          permissions = franchise.permissions || [];
        }
      }
      if (permissions.length > 0) {
        query.name = { $in: permissions };
      }
    } else {
      // For SUPER_ADMIN and ADMIN, show global treatments
      query.franchiseId = null;
    }

    const treatments = await TreatmentMaster.find(query).sort({ name: 1 });
    res.status(200).json({ success: true, data: treatments });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateTreatmentMaster = async (req, res) => {
  try {
    const { id } = req.params;
    const treatmentMaster = await TreatmentMaster.findByIdAndUpdate(id, req.body, { new: true });
    res.status(200).json({ success: true, data: treatmentMaster });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteTreatmentMaster = async (req, res) => {
  try {
    const { id } = req.params;
    await TreatmentMaster.findByIdAndUpdate(id, { isActive: false });
    res.status(200).json({ success: true, message: "Treatment deleted successfully" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createTreatmentMaster,
  getTreatmentMasters,
  updateTreatmentMaster,
  deleteTreatmentMaster,
};
