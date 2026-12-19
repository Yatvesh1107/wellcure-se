const purchaseService =
  require(
    "../services/purchase.service"
  );

const createPurchase =
  async (req, res) => {

    try {

      const result =
        await purchaseService.createPurchase(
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

const getPurchases =
  async (req, res) => {

    try {

      const result =
        await purchaseService.getPurchases(
          req.user
        );

      res.status(200).json({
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

module.exports = {
  createPurchase,
  getPurchases
};