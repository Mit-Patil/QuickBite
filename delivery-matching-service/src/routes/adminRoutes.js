const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const adminHistoryController = require('../controllers/adminHistoryController');
const adminStatsController = require('../controllers/adminStatsController');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));
router.get('/history', adminHistoryController.getHistory);
router.get('/partners', adminHistoryController.listPartners);
router.get('/stats', adminStatsController.getStats);

module.exports = router;