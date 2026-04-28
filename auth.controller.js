const jwt = require('jsonwebtoken');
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

// @desc    Register user
exports.register = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    const { name, email, phone, address, password } = req.body;
    const user = await User.create({ name, email, phone, address, password });
    sendTokenResponse(user, 201, res);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// @desc    Login user
exports.login = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    sendTokenResponse(user, 200, res);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get current user
exports.getMe = async (req, res, next) => {
  if (!ensureDatabase(res)) return;

  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
  res.status(statusCode).json({
    success: true,
    token,
    user: { _id: user._id, name: user.name, email: user.email, points: user.points }
  });
};
