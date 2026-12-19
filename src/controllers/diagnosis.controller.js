// const diagnosisService =
//   require(
//     "../services/diagnosis.service"
//   );

// const createDiagnosis =
//   async (req, res) => {

//     try {

//       const diagnosis =
//         await diagnosisService.createDiagnosis(
//           req.user,
//           req.body
//         );

//       res.status(201).json({
//         success: true,
//         data: diagnosis,
//       });

//     } catch (error) {

//       res.status(400).json({
//         success: false,
//         message:
//           error.message,
//       });

//     }
//   };

// const getDiagnosis =
//   async (req, res) => {

//     try {

//       const result =
//         await diagnosisService.getDiagnosisByPatient(
//           req.params.patientId
//         );

//       res.status(200).json({
//         success: true,
//         data: result,
//       });

//     } catch (error) {

//       res.status(400).json({
//         success: false,
//         message:
//           error.message,
//       });

//     }
//   };

// module.exports = {
//   createDiagnosis,
//   getDiagnosis,
// };


const diagnosisService = require(
  "../services/diagnosis.service"
);

/*
Create Diagnosis
*/

const createDiagnosis = async (
  req,
  res
) => {

  try {

    const diagnosis =
      await diagnosisService.createDiagnosis(
        req.user,
        req.body
      );

    res.status(201).json({
      success: true,
      data: diagnosis,
    });

  } catch (error) {

    res.status(400).json({
      success: false,
      message: error.message,
    });

  }

};

/*
Get Diagnosis By Patient
*/

const getDiagnosis = async (
  req,
  res
) => {

  try {

    const result =
      await diagnosisService.getDiagnosisByPatient(
        req.user,
        req.params.patientId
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

/*
Get Upcoming Follow-ups
*/

const getUpcomingFollowups = async (
  req,
  res
) => {

  try {

    const result =
      await diagnosisService.getUpcomingFollowups(
        req.user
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

module.exports = {
  createDiagnosis,
  getDiagnosis,
  getUpcomingFollowups,
};