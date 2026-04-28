const express = require('express');
const router = express.Router(); // ✅ FIX

const User = require('../models/user.model');
const Pickup = require('../models/pickup.model');
const Device = require('../models/device.model');


// ================= DASHBOARD =================
router.get('/dashboard', async (req, res) => {
    const totalUsers = await User.countDocuments();
    const totalPickups = await Pickup.countDocuments();
    const completedPickups = await Pickup.countDocuments({ status: 'completed' });
    const devicesForSale = await Device.countDocuments({ status: 'available' });

    res.json({
        totalUsers,
        totalPickups,
        completedPickups,
        devicesForSale
    });
});


// ================= PICKUPS =================
router.get('/pickups', async (req, res) => {
    const pickups = await Pickup.find();
    res.json({ pickups });
});


// ================= DEVICES =================
router.get('/devices', async (req, res) => {
    const devices = await Device.find();
    res.json({ devices });
});


// ================= USERS =================
router.get('/users', async (req, res) => {
    const users = await User.find();
    res.json({ users });
});


// ================= REPORTS =================
router.get('/reports', async (req, res) => {
    const totalUsers = await User.countDocuments();
    const totalPickups = await Pickup.countDocuments();
    const completedPickups = await Pickup.countDocuments({ status: 'completed' });
    const devicesAvailable = await Device.countDocuments({ status: 'available' });

    res.json({
        totalUsers,
        totalPickups,
        completedPickups,
        devicesAvailable
    });
});


// ================= CENTERS =================
router.get('/centers', (req, res) => {
    res.json({
        centers: [
            { name: "Center 1", location: "Delhi", contact: "9999999999" },
            { name: "Center 2", location: "Mumbai", contact: "8888888888" }
        ]
    });
});

module.exports = router;