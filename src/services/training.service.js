const TrainingSeries = require("../models/TrainingSeries");
const TrainingVideo = require("../models/TrainingVideo");
const WatchProgress = require("../models/WatchProgress");
const fs = require("fs");
const path = require("path");

/*
===================
SERIES
===================
*/

const createSeries = async (currentUser, data) => {
  const series = await TrainingSeries.create({
    title: data.title,
    description: data.description || "",
    thumbnail: data.thumbnail || "",
    status: data.status || "ACTIVE",
    assignedRoles: data.assignedRoles || [],
    createdBy: currentUser._id,
  });

  return series;
};

const updateSeries = async (currentUser, id, data) => {
  const series = await TrainingSeries.findOneAndUpdate(
    { _id: id },
    { $set: data },
    { new: true }
  );

  if (!series) throw new Error("Series not found");

  return series;
};

const deleteSeries = async (currentUser, id) => {
  const series = await TrainingSeries.findOneAndDelete({ _id: id });
  if (!series) throw new Error("Series not found");

  await TrainingVideo.deleteMany({ seriesId: id });

  return series;
};

const getSeries = async (currentUser, query = {}) => {
  const filter = {};

  if (query.role) {
    filter.assignedRoles = query.role;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    filter.title = { $regex: query.search, $options: "i" };
  }

  const series = await TrainingSeries.find(filter)
    .sort({ order: 1, createdAt: -1 });

  const seriesWithVideoCount = await Promise.all(
    series.map(async (s) => {
      const obj = s.toObject();
      obj.videoCount = await TrainingVideo.countDocuments({ seriesId: s._id });
      return obj;
    })
  );

  return seriesWithVideoCount;
};

const getSeriesById = async (currentUser, id) => {
  const series = await TrainingSeries.findById(id);
  if (!series) throw new Error("Series not found");

  const videos = await TrainingVideo.find({ seriesId: id })
    .sort({ order: 1, createdAt: 1 });

  const obj = series.toObject();
  obj.videos = videos;

  return obj;
};

/*
===================
VIDEOS
===================
*/

const addVideo = async (currentUser, seriesId, data, file) => {
  const series = await TrainingSeries.findById(seriesId);
  if (!series) throw new Error("Series not found");

  let videoUrl = "";

  if (file) {
    videoUrl = `/uploads/training-videos/${file.filename}`;
  }

  const maxOrderVideo = await TrainingVideo.findOne({ seriesId })
    .sort({ order: -1 });

  const video = await TrainingVideo.create({
    seriesId,
    title: data.title,
    description: data.description || "",
    videoUrl,
    duration: Number(data.duration) || 0,
    order: data.order !== undefined ? Number(data.order) : (maxOrderVideo ? maxOrderVideo.order + 1 : 0),
    createdBy: currentUser._id,
  });

  return video;
};

const updateVideo = async (currentUser, id, data, file) => {
  const updateData = { ...data };

  if (file) {
    const oldVideo = await TrainingVideo.findById(id);
    if (oldVideo && oldVideo.videoUrl) {
      const oldPath = path.join(__dirname, "../../", oldVideo.videoUrl);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    updateData.videoUrl = `/uploads/training-videos/${file.filename}`;
  }

  if (updateData.duration !== undefined) {
    updateData.duration = Number(updateData.duration);
  }
  if (updateData.order !== undefined) {
    updateData.order = Number(updateData.order);
  }

  const video = await TrainingVideo.findOneAndUpdate(
    { _id: id },
    { $set: updateData },
    { new: true }
  );

  if (!video) throw new Error("Video not found");

  return video;
};

const deleteVideo = async (currentUser, id) => {
  const video = await TrainingVideo.findById(id);
  if (!video) throw new Error("Video not found");

  if (video.videoUrl) {
    const filePath = path.join(__dirname, "../../", video.videoUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  await TrainingVideo.deleteOne({ _id: id });

  return video;
};

const updateVideoOrder = async (currentUser, seriesId, orderedIds) => {
  for (let i = 0; i < orderedIds.length; i++) {
    await TrainingVideo.findOneAndUpdate(
      { _id: orderedIds[i], seriesId },
      { $set: { order: i } }
    );
  }

  return true;
};

/*
===================
WATCH PROGRESS
===================
*/

const saveProgress = async (currentUser, videoId, progress) => {
  const video = await TrainingVideo.findById(videoId);
  if (!video) throw new Error("Video not found");

  const watchProgress = await WatchProgress.findOneAndUpdate(
    { userId: currentUser._id, videoId },
    {
      $set: {
        progress: Math.min(progress, 100),
        completed: progress >= 90,
      },
    },
    { upsert: true, new: true }
  );

  return watchProgress;
};

const getProgress = async (currentUser, seriesId) => {
  const videos = await TrainingVideo.find({ seriesId }).select("_id");
  const videoIds = videos.map((v) => v._id);

  const progressRecords = await WatchProgress.find({
    userId: currentUser._id,
    videoId: { $in: videoIds },
  });

  const progressMap = {};
  progressRecords.forEach((p) => {
    progressMap[String(p.videoId)] = {
      progress: p.progress,
      completed: p.completed,
    };
  });

  const result = {};
  videoIds.forEach((id) => {
    const key = String(id);
    result[key] = progressMap[key] || { progress: 0, completed: false };
  });

  return result;
};

/*
===================
USER-FACING SERIES
===================
*/

const getUserSeries = async (currentUser) => {
  const role = currentUser.role;

  let roleFilter;
  if (role === "INVENTORY_MANAGER") {
    roleFilter = "INVENTORY_MANAGER";
  } else {
    roleFilter = role;
  }

  const series = await TrainingSeries.find({
    assignedRoles: roleFilter,
    status: "ACTIVE",
  }).sort({ order: 1, createdAt: -1 });

  const seriesWithMeta = await Promise.all(
    series.map(async (s) => {
      const obj = s.toObject();
      const videos = await TrainingVideo.find({ seriesId: s._id })
        .sort({ order: 1 })
        .select("title description duration order");

      const videoIds = videos.map((v) => v._id);
      const progressRecords = await WatchProgress.find({
        userId: currentUser._id,
        videoId: { $in: videoIds },
      });

      const completedCount = progressRecords.filter((p) => p.completed).length;
      const totalVideos = videos.length;

      obj.videos = videos;
      obj.completedCount = completedCount;
      obj.totalVideos = totalVideos;
      obj.progressPercent = totalVideos > 0 ? Math.round((completedCount / totalVideos) * 100) : 0;

      return obj;
    })
  );

  return seriesWithMeta;
};

const getSeriesForPlayback = async (currentUser, seriesId) => {
  const series = await TrainingSeries.findById(seriesId);
  if (!series) throw new Error("Series not found");

  const role = currentUser.role === "INVENTORY_MANAGER" ? "INVENTORY_MANAGER" : currentUser.role;
  if (!series.assignedRoles.includes(role)) {
    throw new Error("You do not have access to this series");
  }

  const videos = await TrainingVideo.find({ seriesId })
    .sort({ order: 1 });

  const videoIds = videos.map((v) => v._id);
  const progressRecords = await WatchProgress.find({
    userId: currentUser._id,
    videoId: { $in: videoIds },
  });

  const progressMap = {};
  progressRecords.forEach((p) => {
    progressMap[String(p.videoId)] = {
      progress: p.progress,
      completed: p.completed,
    };
  });

  const videosWithProgress = videos.map((v) => {
    const obj = v.toObject();
    const prog = progressMap[String(v._id)] || { progress: 0, completed: false };
    obj.watchProgress = prog.progress;
    obj.watchCompleted = prog.completed;
    return obj;
  });

  return {
    ...series.toObject(),
    videos: videosWithProgress,
  };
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
  saveProgress,
  getProgress,
  getUserSeries,
  getSeriesForPlayback,
};
