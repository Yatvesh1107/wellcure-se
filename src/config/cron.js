const cron = require("node-cron");

const startCronJobs = () => {

  // Every day at 8 AM
  cron.schedule("0 8 * * *", async () => {
    console.log("Appointment Reminder Running...");
  });

  // Every 30 mins
  cron.schedule("*/30 * * * *", async () => {
    console.log("Followup Reminder Running...");
  });

};

module.exports = startCronJobs;