// require("dotenv").config();

// const app = require("./app");

// const connectDB = require(
//   "./config/db"
// );

// const startCronJobs = require(
//   "./config/cron"
// );

// connectDB();

// startCronJobs();

// const PORT =
//   process.env.PORT || 4876;

// app.listen(PORT, () => {
//   console.log(
//     `Server Running On Port ${PORT}`
//   );
// });
require("dotenv").config();

const app = require("./app");

const connectDB = require("./config/db");

const startCronJobs = require(
  "./config/cron"
);

connectDB();

startCronJobs();

const PORT =
  process.env.PORT || 4876;

app.listen(PORT, () => {
  console.log(
    `Server Running On Port ${PORT}`
  );
});