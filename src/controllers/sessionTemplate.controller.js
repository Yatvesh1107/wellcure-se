const sessionTemplateService = require("../services/sessionTemplate.service");

const createTemplate = async (req, res) => {
  try {
    const data = await sessionTemplateService.createTemplate(req.user, req.body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getTemplates = async (req, res) => {
  try {
    const data = await sessionTemplateService.getTemplates(req.user);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateTemplate = async (req, res) => {
  try {
    const data = await sessionTemplateService.updateTemplate(
      req.user,
      req.params.id,
      req.body
    );
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteTemplate = async (req, res) => {
  try {
    await sessionTemplateService.deleteTemplate(req.user, req.params.id);
    res.json({ success: true, message: "Template deleted successfully" });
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
