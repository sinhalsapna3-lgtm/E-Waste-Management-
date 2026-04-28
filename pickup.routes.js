const express = require('express');
const { createPickup, getUserPickups, getAllPickups } = require('../controllers/pickup.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);
router.post('/', createPickup);
router.get('/', getUserPickups);
router.get('/user/:userId', getUserPickups);
// user side
router.post('/pickups', createPickup);

// admin side
router.get('/admin/pickups', authorize('admin'), getAllPickups);

module.exports = router;
