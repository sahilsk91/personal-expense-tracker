const express = require('express');
const { body, query } = require('express-validator');
const {
  createExpense,
  getExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense
} = require('../controllers/expenseController');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/authMiddleware');
const { CATEGORIES } = require('../utils/categories');

const router = express.Router();

router.use(protect);

const expenseRules = [
  body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Title must be 2-120 characters'),
  body('amount').custom((v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) throw new Error('Amount must be a valid positive number');
    return true;
  }),
  body('category').isIn(CATEGORIES).withMessage('Please choose a valid category'),
  body('date').isISO8601().withMessage('Date must be a valid date').toDate(),
  body('note').optional({ nullable: true }).trim().isLength({ max: 500 }).withMessage('Note must be at most 500 characters'),
  validate
];

const listRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  query('sort').optional().isIn(['date', 'amount', 'createdAt']).withMessage('Sort must be date, amount or createdAt'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('Order must be asc or desc'),
  query('category').optional().isIn(CATEGORIES).withMessage('Please choose a valid category'),
  validate
];

const EDITABLE = ['title', 'amount', 'category', 'date', 'note'];

// PUT allows partial updates but at least one editable field must be present.
const updateRules = [
  body().custom((value) => {
    if (!value || typeof value !== 'object' || !EDITABLE.some((k) => value[k] !== undefined)) {
      throw new Error('Provide at least one field to update');
    }
    return true;
  }),
  body('title').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Title must be 2-120 characters'),
  body('amount')
    .optional({ nullable: true })
    .custom((v) => {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0) throw new Error('Amount must be a valid positive number');
      return true;
    }),
  body('category').optional().isIn(CATEGORIES).withMessage('Please choose a valid category'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date').toDate(),
  body('note').optional({ nullable: true }).trim().isLength({ max: 500 }).withMessage('Note must be at most 500 characters'),
  validate
];

router.post('/', expenseRules, createExpense);
router.get('/', listRules, getExpenses);
router.get('/:id', getExpenseById);
router.put('/:id', updateRules, updateExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
