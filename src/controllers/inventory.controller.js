const inventoryService =
  require(
    "../services/inventory.service"
  );

const createCategory =
  async (req, res) => {

    try {

      const result =
        await inventoryService.createCategory(
          req.user,
          req.body
        );

      res.status(201).json({
        success: true,
        data: result,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const deleteCategory = async (req, res) => {
  try {
    const result = await inventoryService.deleteCategory(req.user, req.params.id);
    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const createItem =
  async (req, res) => {

    try {

      const result =
        await inventoryService.createItem(
          req.user,
          req.body,
          req.file
        );

      res.status(201).json({
        success: true,
        data: result,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const updateItem = async (req, res) => {
  try {
    const result = await inventoryService.updateItem(
      req.user,
      req.params.id,
      req.body,
      req.file
    );
    res.status(200).json({
      success: true,
      message: "Item updated successfully",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const stockIn =
  async (req, res) => {

    try {

      const result =
        await inventoryService.stockIn(
          req.user,
          req.body
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const stockOut =
  async (req, res) => {

    try {

      const result =
        await inventoryService.stockOut(
          req.user,
          req.body
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const getItems =
  async (req, res) => {

    try {

      const result =
        await inventoryService.getItems(
          req.user,
          req.query
        );

      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const getLowStock =
  async (req, res) => {

    try {

      const result =
        await inventoryService.getLowStock(
          req.user
        );

      res.status(200).json({
        success: true,
        data: result,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};

const getTransactions = async (req, res) => {
  try {
    const result = await inventoryService.getTransactions(req.user, req.query);
    res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getCategories = async (req, res) => {
  try {
    const result = await inventoryService.getCategories(req.user);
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

const getStockOutTransactions = async (req, res) => {
  try {
    const result = await inventoryService.getStockOutTransactions(req.user);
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

const deleteItem = async (req, res) => {
  try {
    const result = await inventoryService.deleteItem(req.user, req.params.id);
    res.status(200).json({
      success: true,
      message: "Item deleted successfully",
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
  createCategory,
  deleteCategory,
  createItem,
  updateItem,
  stockIn,
  stockOut,
  getItems,
  getLowStock,
  getTransactions,
  getCategories,
  getStockOutTransactions,
  deleteItem,
};
