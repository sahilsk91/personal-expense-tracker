const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const AppError = require('../utils/AppError');
const { pick } = require('../utils/pick');
const { CATEGORIES } = require('../utils/categories');
const { monthRange } = require('../services/analyticsService');

const EDITABLE_FIELDS = ['month', 'year', 'totalBudget', 'categoryBudgets'];

/** Sanitise categoryBudgets: only known categories with non-negative numbers. */
const cleanCategoryBudgets = (input) => {
  const out = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
  for (const key of Object.keys(input)) {
    if (!CATEGORIES.includes(key)) continue;
    const value = Number(input[key]);
    if (Number.isFinite(value) && value >= 0) out[key] = value;
  }
  return out;
};

/** Compute actual spending for a month, overall and per category. */
const getSpendingForMonth = async (userId, month, year) => {
  const range = monthRange(year, month);
  const rows = await Expense.aggregate([
    { $match: { userId, date: { $gte: range.$gte, $lt: range.$lt } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }
  ]);

  const byCategory = {};
  let totalSpent = 0;
  for (const r of rows) {
    byCategory[r._id] = { spent: Number(r.total.toFixed(2)), count: r.count };
    totalSpent += r.total;
  }
  return { totalSpent: Number(totalSpent.toFixed(2)), byCategory };
};

/** Enrich a budget document with real spending, remaining amounts and status. */
const enrich = (budget, spending) => {
  const plain = budget.toJSON ? budget.toJSON() : { ...budget };
  const categoryBudgets = plain.categoryBudgets || {};
  const categories = Object.keys(categoryBudgets);

  const spentCategories = new Set(categories);
  for (const c of Object.keys(spending.byCategory)) spentCategories.add(c);

  const categoriesOut = [...spentCategories].map((category) => {
    const limit = Number(categoryBudgets[category] || 0);
    const spent = spending.byCategory[category]?.spent || 0;
    const hasLimit = limit > 0;
    const percentUsed = hasLimit ? Number(((spent / limit) * 100).toFixed(1)) : null;
    let status = 'none';
    if (hasLimit) {
      if (percentUsed >= 100) status = 'over';
      else if (percentUsed >= 80) status = 'warning';
      else status = 'ok';
    }
    return {
      category,
      budget: limit,
      spent,
      remaining: Number((limit - spent).toFixed(2)),
      percentUsed,
      status
    };
  });

  const totalBudget = Number(plain.totalBudget || 0);
  const totalSpent = spending.totalSpent;
  const percentUsed = totalBudget > 0 ? Number(((totalSpent / totalBudget) * 100).toFixed(1)) : null;
  let totalStatus = 'none';
  if (totalBudget > 0) {
    if (percentUsed >= 100) totalStatus = 'over';
    else if (percentUsed >= 80) totalStatus = 'warning';
    else totalStatus = 'ok';
  }

  return {
    ...plain,
    categoryBudgets,
    spent: totalSpent,
    remaining: Number((totalBudget - totalSpent).toFixed(2)),
    percentUsed,
    status: totalStatus,
    categoryStatus: categoriesOut
  };
};

/** GET /api/budgets?month=&year= — defaults to the current month. */
const getBudgets = async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const budgets = await Budget.find({ userId: req.user._id, month, year }).sort({ year: -1, month: -1 });
    const spending = await getSpendingForMonth(req.user._id, month, year);

    res.json({
      success: true,
      month,
      year,
      spending: { totalSpent: spending.totalSpent, byCategory: spending.byCategory },
      budgets: budgets.map((b) => enrich(b, spending))
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/budgets */
const createBudget = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE_FIELDS);
    data.categoryBudgets = cleanCategoryBudgets(req.body.categoryBudgets);

    const exists = await Budget.findOne({ userId: req.user._id, month: data.month, year: data.year });
    if (exists) throw new AppError('A budget already exists for this month. Edit it instead.', 409);

    const budget = await Budget.create({ ...data, userId: req.user._id });
    const spending = await getSpendingForMonth(req.user._id, budget.month, budget.year);
    res.status(201).json({ success: true, message: 'Budget created', budget: enrich(budget, spending) });
  } catch (err) {
    next(err);
  }
};

/** PUT /api/budgets/:id */
const updateBudget = async (req, res, next) => {
  try {
    const data = pick(req.body, EDITABLE_FIELDS);
    if (req.body.categoryBudgets !== undefined) data.categoryBudgets = cleanCategoryBudgets(req.body.categoryBudgets);

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: data },
      { new: true, runValidators: true, context: 'query' }
    );
    if (!budget) throw new AppError('Budget not found', 404);

    const spending = await getSpendingForMonth(req.user._id, budget.month, budget.year);
    res.json({ success: true, message: 'Budget updated', budget: enrich(budget, spending) });
  } catch (err) {
    next(err);
  }
};

/** DELETE /api/budgets/:id */
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!budget) throw new AppError('Budget not found', 404);
    res.json({ success: true, message: 'Budget deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget, getSpendingForMonth };
