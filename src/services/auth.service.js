const bcrypt = require("bcryptjs");
const User = require("../models/User");
const generateToken = require("../utils/jwt");

const login = async (email, password) => {
  const user = await User.findOne({
    email: email.toLowerCase(),
  });

  if (!user) {
    throw new Error("Invalid Credentials");
  }

  const isMatch = await bcrypt.compare(
    password,
    user.password
  );

  if (!isMatch) {
    throw new Error("Invalid Credentials");
  }

  const token = generateToken(user);

  let hospitalBranding = {};
  if (user.role === "FRANCHISE") {
    hospitalBranding = {
      hospitalName: user.hospitalName,
      hospitalLogo: user.hospitalLogo,
      hospitalAddress: user.hospitalAddress,
      hospitalContact: user.hospitalContact,
      hospitalEmail: user.hospitalEmail,
      hospitalWebsite: user.hospitalWebsite,
      headerText: user.headerText,
      footerText: user.footerText,
    };
  } else if (user.franchiseId) {
    const franchise = await User.findById(user.franchiseId);
    if (franchise) {
      hospitalBranding = {
        hospitalName: franchise.hospitalName,
        hospitalLogo: franchise.hospitalLogo,
        hospitalAddress: franchise.hospitalAddress,
        hospitalContact: franchise.hospitalContact,
        hospitalEmail: franchise.hospitalEmail,
        hospitalWebsite: franchise.hospitalWebsite,
        headerText: franchise.headerText,
        footerText: franchise.footerText,
      };
    }
  }

  return {
    token,
    user: {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      franchiseId: user.franchiseId,
      permissions: user.permissions,
      digitalSignature: user.digitalSignature,
      ...hospitalBranding
    },
  };
};

const changePassword = async (
  userId,
  oldPassword,
  newPassword
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User Not Found");
  }

  const isMatch = await bcrypt.compare(
    oldPassword,
    user.password
  );

  if (!isMatch) {
    throw new Error("Old Password Incorrect");
  }

  user.password = await bcrypt.hash(
    newPassword,
    10
  );

  await user.save();

  return {
    message: "Password Changed Successfully",
  };
};



module.exports = {
  login,
  changePassword,
};