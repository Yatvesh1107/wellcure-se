const CasepaperTemplate = require("../models/CasepaperTemplate");

const createTemplate = async (req, res) => {
  try {
    const franchiseId = req.user.role === "FRANCHISE" ? req.user._id : req.user.franchiseId;
    
    if (req.body.isDefault) {
      await CasepaperTemplate.updateMany(
        { franchiseId, treatmentType: req.body.treatmentType },
        { isDefault: false }
      );
    }

    const template = await CasepaperTemplate.create({
      ...req.body,
      franchiseId,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, data: template });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTemplates = async (req, res) => {
  try {
    const franchiseId = req.user.role === "FRANCHISE" ? req.user._id : req.user.franchiseId;
    const templates = await CasepaperTemplate.find({ franchiseId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: templates });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateTemplate = async (req, res) => {
  try {
    const franchiseId = req.user.role === "FRANCHISE" ? req.user._id : req.user.franchiseId;
    
    if (req.body.isDefault) {
      await CasepaperTemplate.updateMany(
        { franchiseId, treatmentType: req.body.treatmentType, _id: { $ne: req.params.id } },
        { isDefault: false }
      );
    }

    const template = await CasepaperTemplate.findOneAndUpdate(
      { _id: req.params.id, franchiseId },
      req.body,
      { new: true }
    );
    if (!template) {
      return res.status(404).json({ success: false, message: "Template not found" });
    }
    res.status(200).json({ success: true, data: template });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteTemplate = async (req, res) => {
  try {
    const franchiseId = req.user.role === "FRANCHISE" ? req.user._id : req.user.franchiseId;
    const template = await CasepaperTemplate.findOneAndDelete({ _id: req.params.id, franchiseId });
    if (!template) {
      return res.status(404).json({ success: false, message: "Template not found" });
    }
    res.status(200).json({ success: true, message: "Template deleted" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createTemplate,
  getTemplates,
  updateTemplate,
  deleteTemplate,
};
