const visitService = require("../services/visit.service");

const createVisit = async (req, res) => {
  try {
    const visit = await visitService.createVisit(req.user, req.body);
    res.status(201).json({ success: true, data: visit });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTodayQueue = async (req, res) => {
  try {
    const queue = await visitService.getTodayQueue(req.user, req.query.doctorId);
    res.status(200).json({ success: true, data: queue });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateVisit = async (req, res) => {
  try {
    const visit = await visitService.updateVisit(req.params.id, req.body);
    res.status(200).json({ success: true, data: visit });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createVisit,
  getTodayQueue,
  updateVisit,
};
