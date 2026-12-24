const express = require('express');
const { query } = require('express-validator');
const { category, trends, reports, exportCSV } = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');

const router = express.Router();

router.use(protect);

const commonRules = [
  query('from').optional().isISO8601().withMessage('From date must be valid').toDate(),
  query('to').optional().isISO8601().withMessage('To date must be valid').toDate(),
  validate
];

router.get('/category', commonRules, category);
router.get(
  '/trends',
  [...commonRules, query('granularity').optional().isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid granularity'), validate],
  trends
);
router.get('/reports', commonRules, reports);
router.get('/export', commonRules, exportCSV);

module.exports = router;
