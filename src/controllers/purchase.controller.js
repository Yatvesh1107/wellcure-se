const purchaseService = require("../services/purchase.service");

const createPurchase = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (typeof payload.items === "string") {
      payload.items = JSON.parse(payload.items);
    }
    if (req.file) {
      payload.billFile = `/uploads/inventory-bills/${req.file.filename}`;
      payload.billFileName = req.file.originalname;
    }

    const result = await purchaseService.createPurchase(req.user, payload);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getPurchases = async (req, res) => {
  try {
    const result = await purchaseService.getPurchases(req.user, req.query);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updatePurchasePayment = async (req, res) => {
  try {
    const result = await purchaseService.updatePurchasePayment(
      req.user,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updatePurchase = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (typeof payload.items === "string") {
      payload.items = JSON.parse(payload.items);
    }
    if (req.file) {
      payload.billFile = `/uploads/inventory-bills/${req.file.filename}`;
      payload.billFileName = req.file.originalname;
    }

    const result = await purchaseService.updatePurchase(
      req.user,
      req.params.id,
      payload
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const deletePurchase = async (req, res) => {
  try {
    const result = await purchaseService.deletePurchase(req.user, req.params.id);
    res.status(200).json({
      success: true,
      message: "Purchase bill deleted successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createPurchase,
  getPurchases,
  updatePurchasePayment,
  updatePurchase,
  deletePurchase,
};
