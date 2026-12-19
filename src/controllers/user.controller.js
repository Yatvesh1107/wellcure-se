const userService = require(
  "../services/user.service"
);


const getDoctorDropdown =
  async (req, res) => {

    try {

      const doctors =
        await userService.getDoctorDropdown(
          req.user
        );

      res.status(200).json({
        success: true,
        data: doctors,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }

};




const createUser = async (
  req,
  res
) => {
  try {

    const user =
      await userService.createUser(
        req.user,
        req.body
      );

    res.status(201).json({
      success: true,
      data: user,
    });

  } catch (error) {

    res.status(400).json({
      success: false,
      message: error.message,
    });

  }
};

/**
 * Bind a fixed role from the route so dedicated staff/admin endpoints do not
 * depend on the client sending `role` in the request body.
 */
const createUserWithRole = (assignedRole) => async (req, res) => {
  try {
    const user = await userService.createUser(req.user, {
      ...req.body,
      role: assignedRole,
    });

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getUsers = async (
  req,
  res
) => {

  try {

    const users =
      await userService.getUsers(
        req.user
      );

    res.status(200).json({
      success: true,
      data: users,
    });

  } catch (error) {

    res.status(400).json({
      success: false,
      message: error.message,
    });

  }

};


const getAdmins = async (
  req,
  res
) => {

  try {

    const admins =
      await userService.getAdmins();

    res.status(200).json({
      success: true,
      data: admins,
    });

  } catch (error) {

    res.status(400).json({
      success: false,
      message: error.message,
    });

  }

};
const getFranchiseDoctors = async (req, res) => {
  try {
    const doctors = await userService.getFranchiseDoctors(req.user);
    res.status(200).json({
      success: true,
      data: doctors,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updateHospitalBranding = async (req, res) => {
  try {
    const user = await userService.updateHospitalBranding(req.user._id, req.body);
    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getBranding = async (req, res) => {
  try {
    const branding = await userService.getBranding(req.user);
    res.status(200).json({
      success: true,
      data: branding,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getFranchiseStats = async (req, res) => {
  try {
    const stats = await userService.getFranchiseStats(req.user);
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getAdminStats = async (req, res) => {
  try {
      const stats = await userService.getAdminStats(req.user, req.query);
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getRevenueAnalytics = async (req, res) => {
  try {
    const analytics = await userService.getRevenueAnalytics(req.user, req.query);
    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getAdminSystemOverview = async (req, res) => {
  try {
    const overview = await userService.getAdminSystemOverview(req.query);
    res.status(200).json({ success: true, data: overview });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getDoctors = async (req, res) => {
  try {
    const data = await userService.getDoctors(req.user, req.query);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getReceptionists = async (req, res) => {
  try {
    const data = await userService.getReceptionists(req.user, req.query);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getInventoryManagers = async (req, res) => {
  try {
    const data = await userService.getInventoryManagers(req.user, req.query);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getFranchises = async (req, res) => {
  try {
    const data = await userService.getFranchises(req.user, req.query);
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateSignature = async (req, res) => {
  try {
    const user = await userService.updateSignature(req.user, req.body);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateUser = async (req, res) => {
  try {
    const user = await userService.updateUser(req.user, req.params.id, req.body);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createUser,
  createUserWithRole,
  getUsers,
  getAdmins,
  getFranchiseDoctors,
  getDoctorDropdown,
  updateHospitalBranding,
  getBranding,
  getFranchiseStats,
  getAdminStats,
  getRevenueAnalytics,
  getAdminSystemOverview,
  getDoctors,
  getReceptionists,
  getInventoryManagers,
  getFranchises,
  updateUser,
  updateSignature
};