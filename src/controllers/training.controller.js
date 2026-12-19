const trainingService = require("../services/training.service");
const TrainingVideo = require("../models/TrainingVideo");
const fs = require("fs");
const path = require("path");

/*
===================
SERIES CRUD
===================
*/

const createSeries = async (req, res) => {
  try {
    const result = await trainingService.createSeries(req.user, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateSeries = async (req, res) => {
  try {
    const result = await trainingService.updateSeries(req.user, req.params.id, req.body);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteSeries = async (req, res) => {
  try {
    await trainingService.deleteSeries(req.user, req.params.id);
    res.status(200).json({ success: true, message: "Series deleted" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getSeries = async (req, res) => {
  try {
    const result = await trainingService.getSeries(req.user, req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getSeriesById = async (req, res) => {
  try {
    const result = await trainingService.getSeriesById(req.user, req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/*
===================
VIDEO CRUD
===================
*/

const addVideo = async (req, res) => {
  try {
    const result = await trainingService.addVideo(req.user, req.params.seriesId, req.body, req.file);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateVideo = async (req, res) => {
  try {
    const result = await trainingService.updateVideo(req.user, req.params.id, req.body, req.file);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteVideo = async (req, res) => {
  try {
    await trainingService.deleteVideo(req.user, req.params.id);
    res.status(200).json({ success: true, message: "Video deleted" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateVideoOrder = async (req, res) => {
  try {
    await trainingService.updateVideoOrder(req.user, req.params.seriesId, req.body.orderedIds);
    res.status(200).json({ success: true, message: "Order updated" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/*
===================
VIDEO STREAMING
===================
*/

const streamVideo = async (req, res) => {
  try {
    const video = await TrainingVideo.findById(req.params.id);
    if (!video || !video.videoUrl) {
      return res.status(404).json({ success: false, message: "Video not found" });
    }

    const filePath = path.join(__dirname, "../../", video.videoUrl);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "Video file not found" });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    res.set({
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "Pragma": "no-cache",
    });

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;

      const stream = fs.createReadStream(filePath, { start, end });

      res.status(206);
      res.set({
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Content-Length": chunksize,
        "Content-Type": "video/mp4",
      });

      stream.pipe(res);
    } else {
      res.status(200);
      res.set({
        "Content-Length": fileSize,
        "Content-Type": "video/mp4",
      });

      fs.createReadStream(filePath).pipe(res);
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to stream video" });
  }
};

/*
===================
WATCH PROGRESS
===================
*/

const saveProgress = async (req, res) => {
  try {
    const result = await trainingService.saveProgress(req.user, req.params.videoId, req.body.progress);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getProgress = async (req, res) => {
  try {
    const result = await trainingService.getProgress(req.user, req.params.seriesId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/*
===================
USER-FACING
===================
*/

const getUserSeries = async (req, res) => {
  try {
    const result = await trainingService.getUserSeries(req.user);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const getSeriesForPlayback = async (req, res) => {
  try {
    const result = await trainingService.getSeriesForPlayback(req.user, req.params.id);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  createSeries,
  updateSeries,
  deleteSeries,
  getSeries,
  getSeriesById,
  addVideo,
  updateVideo,
  deleteVideo,
  updateVideoOrder,
  streamVideo,
  saveProgress,
  getProgress,
  getUserSeries,
  getSeriesForPlayback,
};
