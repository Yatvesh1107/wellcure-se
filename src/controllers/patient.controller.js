const patientService =
  require(
    "../services/patient.service"
  );

const createPatient =
  async (req, res) => {

    try {

      // const patient =
      //   await patientService.createPatient(
      //     req.user,
      //     req.body
      //   );

      // res.status(201).json({
      //   success: true,
      //   data: patient,
      // });
      const patient =
  await patientService.createPatient(
    req.user,
    req.body
  );

res.status(200).json({
  success: true,
  data: patient,
});

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }
  };

const getPatients =
  async (req, res) => {

    try {

      const patients =
        await patientService.getPatients(
          req.user,
          req.query
        );

      res.status(200).json({
        success: true,
        data: patients.data,
        pagination: patients.pagination,
      });

    } catch (error) {

      res.status(400).json({
        success: false,
        message:
          error.message,
      });

    }
  };




  const searchPatient = async (
  req,
  res
) => {
  try {

    const { search } = req.query;

    const patients =
      await patientService.searchPatient(
        req.user,
        search
      );

    res.status(200).json({
      success: true,
      data: patients,
    });

  } catch (error) {

    res.status(400).json({
      success: false,
      message: error.message,
    });

    }
    };

    const updatePatient = async (req, res) => {
    try {
    const patient = await patientService.updatePatient(req.user, req.params.id, req.body);
    res.status(200).json({ success: true, data: patient });
    } catch (error) {
    res.status(400).json({ success: false, message: error.message });
    }
    };

    const deletePatient = async (req, res) => {
    try {
    const patient = await patientService.deletePatient(req.user, req.params.id);
    res.status(200).json({ success: true, message: "Patient deleted successfully", data: patient });
    } catch (error) {
    res.status(400).json({ success: false, message: error.message });
    }
    };

    module.exports = {
    createPatient,
    getPatients,
    searchPatient,
    updatePatient,
    deletePatient,
    };
