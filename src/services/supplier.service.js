const Supplier = require(
  "../models/Supplier"
);

/*
Create Supplier
*/

const createSupplier = async (
  currentUser,
  data
) => {

  const existingSupplier =
    await Supplier.findOne({
      mobile: data.mobile,
      franchiseId:
        currentUser.franchiseId ||
        currentUser._id,
    });

  if (existingSupplier) {
    throw new Error(
      "Supplier already exists"
    );
  }

  return await Supplier.create({
    ...data,

    franchiseId:
      currentUser.franchiseId ||
      currentUser._id,

    createdBy:
      currentUser._id,
  });

};

/*
Get Suppliers
*/

const getSuppliers = async (
  currentUser
) => {

  let franchiseId;

  if (
    currentUser.role ===
    "FRANCHISE"
  ) {

    franchiseId =
      currentUser._id;

  } else {

    franchiseId =
      currentUser.franchiseId;

  }

  return await Supplier.find({
    franchiseId,
  }).sort({
    createdAt: -1,
  });

};

/*
Get Supplier By Id
*/

const getSupplierById =
  async (
    currentUser,
    supplierId
  ) => {

    return await Supplier.findById(
      supplierId
    );

  };

/*
Update Supplier
*/

const updateSupplier =
  async (
    currentUser,
    supplierId,
    data
  ) => {

    const supplier =
      await Supplier.findById(
        supplierId
      );

    if (!supplier) {
      throw new Error(
        "Supplier Not Found"
      );
    }

    Object.assign(
      supplier,
      data
    );

    await supplier.save();

    return supplier;

  };

/*
Delete Supplier
*/

const deleteSupplier =
  async (
    currentUser,
    supplierId
  ) => {

    const supplier =
      await Supplier.findById(
        supplierId
      );

    if (!supplier) {
      throw new Error(
        "Supplier Not Found"
      );
    }

    await supplier.deleteOne();

    return {
      message:
        "Supplier Deleted Successfully",
    };

  };

module.exports = {
  createSupplier,
  getSuppliers,
  getSupplierById,
  updateSupplier,
  deleteSupplier,
};