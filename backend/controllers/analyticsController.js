const { toCSV } = require('../services/csvService');
const { getCategoryBreakdown, getTrends, getReport, buildExpenseFilter } = require('../services/analyticsService');
const Expense = require('../models/Expense');

/** GET /api/analytics/category?from=&to= */
const category = async (req, res, next) => {
  try {
    const data = await getCategoryBreakdown(req.user._id, req.query);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

/** GET /api/analytics/trends?from=&to=&granularity=daily|weekly|monthly */
const trends = async (req, res, next) => {
  try {
    const data = await getTrends(req.user._id, req.query);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

/** GET /api/analytics/reports?from=&to= */
const reports = async (req, res, next) => {
  try {
    const data = await getReport(req.user._id, req.query);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

/** GET /api/analytics/export — CSV download honouring the same filters. */
const exportCSV = async (req, res, next) => {
  try {
    const filter = buildExpenseFilter(req.user._id, req.query);
    const rows = await Expense.find(filter).sort({ date: -1 }).limit(10000).lean();

    const columns = [
      { label: 'Title', value: (r) => r.title },
      { label: 'Amount', value: (r) => r.amount.toFixed(2) },
      { label: 'Category', value: (r) => r.category },
      { label: 'Date', value: (r) => new Date(r.date).toISOString().slice(0, 10) },
      { label: 'Note', value: (r) => r.note || '' },
      { label: 'Created At', value: (r) => new Date(r.createdAt).toISOString() },
      { label: 'Updated At', value: (r) => new Date(r.updatedAt).toISOString() }
    ];

    const csv = toCSV(rows, columns);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="expenses_${stamp}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

module.exports = { category, trends, reports, exportCSV };
