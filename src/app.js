
const express = require("express");
// const path = require("path");
const cors = require("cors");
const morgan = require("morgan");
const statusMonitor = require("express-status-monitor");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");

const patientRoutes = require(
  "./routes/patient.routes"
);

const diagnosisRoutes = require(
  "./routes/diagnosis.routes"
);

const errorHandler = require(
  "./middleware/error"
);
const inventoryRoutes =
  require(
    "./routes/inventory.routes"
  );

  const supplierRoutes =
  require(
    "./routes/supplier.routes"
  );

  const purchaseRoutes =
  require(
    "./routes/purchase.routes"
  );

const medicineSaleRoutes =
  require(
    "./routes/medicineSale.routes"
  );

const visitRoutes = require("./routes/visit.routes");
const treatmentRoutes = require("./routes/treatment.routes");
const treatmentMasterRoutes = require("./routes/treatmentMaster.routes");
const templateRoutes = require("./routes/template.routes");
const reportRoutes = require("./routes/report.routes");
const sessionTemplateRoutes = require("./routes/sessionTemplate.routes");
const trainingRoutes = require("./routes/training.routes");
const statusRoutes = require("./routes/status.routes");


const app = express();

app.use(cors());

app.use(statusMonitor({
  path: "/status",
  title: "DR SHIIVANAND - Server Status",
  theme: "default.css",
  spans: [{
    interval: 1,
    retention: 60,
  }, {
    interval: 5,
    retention: 60,
  }, {
    interval: 15,
    retention: 60,
  }],
  chartVisibility: {
    cpu: true,
    memory: true,
    load: true,
    eventLoop: true,
    heap: true,
    responseTime: true,
    rps: true,
    statusCodes: true,
  },
  healthChecks: [],
}));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use(morgan("dev"));

const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
  res.json({
    success: true,
    message:
      "Ayurveda Franchise API Running",
  });
});

/*
Auth
*/
app.use(
  "/api/auth",
  authRoutes
);

/*
Users
*/
app.use(
  "/api/users",
  userRoutes
);

app.use(
  "/api/purchases",
  purchaseRoutes
);

app.use(
  "/api/medicine-sales",
  medicineSaleRoutes
);

app.use(
  "/api/suppliers",
  supplierRoutes
);

app.use(
  "/api/inventory",
  inventoryRoutes
);
/*
Patients
*/
app.use(
  "/api/patients",
  patientRoutes
);

/*
Diagnosis
*/
app.use(
  "/api/diagnosis",
  diagnosisRoutes
);

app.use(
  "/api/visits",
  visitRoutes
);

app.use(
  "/api/treatments",
  treatmentRoutes
);

app.use(
  "/api/treatment-masters",
  treatmentMasterRoutes
);

app.use(
  "/api/templates",
  templateRoutes
);

app.use(
  "/api/reports",
  reportRoutes
);

app.use(
  "/api/session-templates",
  sessionTemplateRoutes
);

app.use(
  "/api/training",
  trainingRoutes
);

app.use(
  "/server-status",
  statusRoutes
);

app.use(errorHandler);

module.exports = app;
