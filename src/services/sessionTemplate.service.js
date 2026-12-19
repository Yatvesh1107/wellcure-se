const SessionTemplate = require("../models/SessionTemplate");

const getFranchiseId = (currentUser) =>
  currentUser.role === "FRANCHISE"
    ? currentUser._id
    : currentUser.franchiseId;

const createTemplate = async (currentUser, data) => {
  return SessionTemplate.create({
    ...data,
    franchiseId: getFranchiseId(currentUser),
    createdBy: currentUser._id,
  });
};

const getTemplates = async (currentUser) => {
  return SessionTemplate.find({
    franchiseId: getFranchiseId(currentUser),
    isActive: true,
  }).sort({ name: 1 });
};

const updateTemplate = async (currentUser, id, data) => {
  const template = await SessionTemplate.findOne({
    _id: id,
    franchiseId: getFranchiseId(currentUser),
  });

  if (!template) {
    throw new Error("Template not found");
  }

  Object.assign(template, data);
  await template.save();
  return template;
};

const deleteTemplate = async (currentUser, id) => {
  const template = await SessionTemplate.findOne({
    _id: id,
    franchiseId: getFranchiseId(currentUser),
  });

  if (!template) {
    throw new Error("Template not found");
  }

  template.isActive = false;
  await template.save();
  return template;
};

module.exports = {
  createTemplate,
  getTemplates,
  updateTemplate,
  deleteTemplate,
};
