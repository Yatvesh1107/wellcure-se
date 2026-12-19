const treatmentService = require("../services/treatment.service");

const createTreatment = async (req, res) => {
  try {
    const data = await treatmentService.createTreatment(req.user, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTreatments = async (req, res) => {
  try {
    const result = await treatmentService.getTreatments(req.user, req.query);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTreatment = async (req, res) => {
  try {
    const data = await treatmentService.getTreatment(req.user, req.params.id);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateTreatment = async (req, res) => {
  try {
    const data = await treatmentService.updateTreatment(
      req.user,
      req.params.id,
      req.body
    );
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateSession = async (req, res) => {
  try {
    const data = await treatmentService.updateSession(
      req.user,
      req.params.id,
      req.params.sessionId,
      req.body
    );
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createTreatment,
  getTreatments,
  getTreatment,
  updateTreatment,
  updateSession,
};
