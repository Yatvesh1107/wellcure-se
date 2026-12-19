const supplierService =
  require(
    "../services/supplier.service"
  );

const createSupplier =
  async (req, res) => {

    try {

      const result =
        await supplierService.createSupplier(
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

const getSuppliers =
  async (req, res) => {

    try {

      const result =
        await supplierService.getSuppliers(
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

const getSupplierById =
  async (req, res) => {

    try {

      const result =
        await supplierService.getSupplierById(
          req.user,
          req.params.id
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

const updateSupplier =
  async (req, res) => {

    try {

      const result =
        await supplierService.updateSupplier(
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
        message:
          error.message,
      });

    }

};

const deleteSupplier =
  async (req, res) => {

    try {

      const result =
        await supplierService.deleteSupplier(
          req.user,
          req.params.id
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

module.exports = {
  createSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};