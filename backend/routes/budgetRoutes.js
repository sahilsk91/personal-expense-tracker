const express = require('express');
const { body, query } = require('express-validator');
const { getBudgets, createBudget, updateBudget, deleteBudget } = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validate');
const { CATEGORIES } = require('../utils/categories');

const router = express.Router();

router.use(protect);

const budgetRules = [
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12').toInt(),
  body('year').isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100').toInt(),
  body('totalBudget').custom((v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error('Total budget must be a non-negative number');
    return true;
  }),
  body('categoryBudgets').optional({ nullable: true }).isObject().withMessage('Category budgets must be an object'),
  validate
];

const updateRules = [
  body('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12').toInt(),
  body('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100').toInt(),
  body('totalBudget').optional({ nullable: true }).custom((v) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error('Total budget must be a non-negative number');
    return true;
  }),
  body('categoryBudgets').optional({ nullable: true }).isObject().withMessage('Category budgets must be an object'),
  validate
];

router.get(
  '/',
  [
    query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
    query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Year must be between 2000 and 2100'),
    validate
  ],
  getBudgets
);
router.post('/', budgetRules, createBudget);
router.put('/:id', updateRules, updateBudget);
router.delete('/:id', deleteBudget);

module.exports = router;
