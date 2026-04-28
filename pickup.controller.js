const Pickup = require('../models/pickup.model');
const User = require('../models/user.model');
const mongoose = require('mongoose');

const ensureDatabase = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database is not connected. Start MongoDB or update MONGO_URI in .env.'
    });
    return false;
  }

  return true;
};

// @desc    Schedule a pickup
exports.createPickup = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    req.body.userId = req.user.id;
    req.body.trackingId = 'TRACK-' + Date.now();
    req.body.points = req.body.quantity * 10;

    const pickup = await Pickup.create(req.body);
    await User.findByIdAndUpdate(req.user.id, { $inc: { points: pickup.points, pickupCount: 1 } });

    res.status(201).json({ success: true, pickup });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Get user pickups
exports.getUserPickups = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    const userId = req.params.userId || req.user.id;
    const pickups = await Pickup.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, pickups });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all pickups for admin
exports.getAllPickups = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    const pickups = await Pickup.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, pickups });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
