const reportService = require("../services/report.service");

const uploadReport = async (req, res) => {
  try {
    const report = await reportService.uploadReport(req.user, req.body);
    res.status(201).json({
      success: true,
      data: report,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getReports = async (req, res) => {
  try {
    const reports = await reportService.getReportsByPatient(req.user, req.params.patientId);
    res.status(200).json({
      success: true,
      data: reports,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const deleteReport = async (req, res) => {
  try {
    await reportService.deleteReport(req.user, req.params.id);
    res.status(200).json({
      success: true,
      message: "Report deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  uploadReport,
  getReports,
  deleteReport,
};
