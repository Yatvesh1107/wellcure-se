const medicineSaleService =
  require(
    "../services/medicineSale.service"
  );

const createSale =
  async (req, res) => {

    try {

      const result =
        await medicineSaleService.createSale(
          req.user,
          req.body
        );

      res.status(201).json({
        success: true,
        data: result
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message
      });

    }

};

const getSales =
  async (req, res) => {

    try {

      const result =
        await medicineSaleService.getSales(
          req.user,
          req.query
        );

      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message
      });

    }

};

const getPendingPrescriptions = async (req, res) => {
  try {
    const result = await medicineSaleService.getPendingPrescriptions(req.user);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  createSale,
  getSales,
  getPendingPrescriptions
};
