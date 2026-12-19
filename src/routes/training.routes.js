const router = require("express").Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const auth = require("../middleware/auth");
const role = require("../middleware/role");
const domainRestriction = require("../middleware/domainRestriction");
const trainingController = require("../controllers/training.controller");

const uploadDir = path.join(__dirname, "../../uploads/training-videos");
const thumbnailDir = path.join(__dirname, "../../uploads/training-thumbnails");

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(thumbnailDir)) fs.mkdirSync(thumbnailDir, { recursive: true });

const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const thumbnailStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, thumbnailDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const uploadVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".mp4", ".webm", ".ogg", ".mov", ".avi", ".mkv"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only video files are allowed"));
    }
  },
});

const uploadThumbnail = multer({
  storage: thumbnailStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".webp"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

/*
===================
SERIES
===================
*/

router.post(
  "/series",
  auth,
  role("ADMIN"),
  uploadThumbnail.single("thumbnail"),
  (req, res) => {
    if (req.file) {
      req.body.thumbnail = `${req.protocol}://${req.get("host")}/uploads/training-thumbnails/${req.file.filename}`;
    }
    trainingController.createSeries(req, res);
  }
);

router.put(
  "/series/:id",
  auth,
  role("ADMIN"),
  uploadThumbnail.single("thumbnail"),
  (req, res) => {
    if (req.file) {
      req.body.thumbnail = `${req.protocol}://${req.get("host")}/uploads/training-thumbnails/${req.file.filename}`;
    }
    trainingController.updateSeries(req, res);
  }
);

router.delete(
  "/series/:id",
  auth,
  role("ADMIN"),
  trainingController.deleteSeries
);

router.get(
  "/series",
  auth,
  trainingController.getSeries
);

router.get(
  "/series/:id",
  auth,
  trainingController.getSeriesById
);

/*
===================
VIDEOS
===================
*/

router.post(
  "/series/:seriesId/videos",
  auth,
  role("ADMIN"),
  uploadVideo.single("video"),
  trainingController.addVideo
);

router.put(
  "/videos/:id",
  auth,
  role("ADMIN"),
  uploadVideo.single("video"),
  trainingController.updateVideo
);

router.delete(
  "/videos/:id",
  auth,
  role("ADMIN"),
  trainingController.deleteVideo
);

router.put(
  "/series/:seriesId/videos/order",
  auth,
  role("ADMIN"),
  trainingController.updateVideoOrder
);

/*
===================
VIDEO STREAMING (domain restricted)
===================
*/

router.get(
  "/video/:id/stream",
  auth,
  domainRestriction,
  trainingController.streamVideo
);

/*
===================
WATCH PROGRESS
===================
*/

router.post(
  "/progress/:videoId",
  auth,
  trainingController.saveProgress
);

router.get(
  "/progress/:seriesId",
  auth,
  trainingController.getProgress
);

/*
===================
USER-FACING
===================
*/

router.get(
  "/user/series",
  auth,
  trainingController.getUserSeries
);

router.get(
  "/user/series/:id",
  auth,
  trainingController.getSeriesForPlayback
);

module.exports = router;
