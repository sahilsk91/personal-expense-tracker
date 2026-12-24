const Expense = require('../models/Expense');
const AppError = require('../utils/AppError');
const { pick } = require('../utils/pick');
const { buildExpenseFilter } = require('../services/analyticsService');

const EDITABLE_FIELDS = ['title', 'amount', 'category', 'date', 'note'];
const SORTABLE = { date: 'date', amount: 'amount', createdAt: 'createdAt' };

/** POST /api/expenses */
const createExpense = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE_FIELDS);
    const expense = await Expense.create({ ...data, userId: req.user._id });
    res.status(201).json({ success: true, message: 'Expense added', expense });
  } catch (err) {
    next(err);
  }
};

/** GET /api/expenses — search, filter, sort, paginate (own records only). */
const getExpenses = async (req, res, next) => {
  try {
    const filter = buildExpenseFilter(req.user._id, req.query);

    const sortField = SORTABLE[req.query.sort] || 'date';
    const sortOrder = String(req.query.order).toLowerCase() === 'asc' ? 1 : -1;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const [total, expenses] = await Promise.all([
      Expense.countDocuments(filter),
      Expense.find(filter)
        .sort({ [sortField]: sortOrder, _id: sortOrder })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
    ]);

    res.json({
      success: true,
      expenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasNext: page * limit < total,
        hasPrev: page > 1
      }
    });
  } catch (err) {
    next(err);
  }
};

/** GET /api/expenses/:id */
const getExpenseById = async (req, res, next) => {
  try {
    const expense = await Expense.findOne({ _id: req.params.id, userId: req.user._id }).lean();
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, expense });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/expenses/:id */
const updateExpense = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE_FIELDS);
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: data },
      { new: true, runValidators: true, context: 'query' }
    );
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, message: 'Expense updated', expense });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/expenses/:id */
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!expense) throw new AppError('Expense not found', 404);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createExpense, getExpenses, getExpenseById, updateExpense, deleteExpense };
