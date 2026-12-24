const mongoose = require('mongoose');
const Expense = require('../models/Expense');

const DAY_MS = 24 * 60 * 60 * 1000;

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

const endOfDay = (d) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

const isValidDate = (v) => v instanceof Date && !Number.isNaN(v.getTime());

/**
 * Build the shared Mongo filter from request query params.
 * Only the authenticated user's records are ever matched.
 */
const buildExpenseFilter = (userId, query = {}) => {
  const filter = { userId: toObjectId(userId) };

  if (query.category) filter.category = query.category;

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) {
      const from = startOfDay(new Date(query.from));
      if (isValidDate(from)) filter.date.$gte = from;
    }
    if (query.to) {
      const to = endOfDay(new Date(query.to));
      if (isValidDate(to)) filter.date.$lte = to;
    }
    if (Object.keys(filter.date).length === 0) delete filter.date;
  }

  if (query.search && String(query.search).trim()) {
    const rx = new RegExp(String(query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { note: rx }];
  }

  return filter;
};

/** Earliest expense date of a user (used as a default range start). */
const getEarliestDate = async (userId) => {
  const first = await Expense.findOne({ userId: toObjectId(userId) }).sort({ date: 1 }).select('date').lean();
  return first ? first.date : null;
};

const monthRange = (year, month) => ({
  $gte: new Date(year, month - 1, 1, 0, 0, 0, 0),
  $lt: new Date(year, month, 1, 0, 0, 0, 0)
});

/**
 * Dashboard summary: totals for the selected period plus today / this month
 * figures, transaction count, average daily spend, highest category and
 * recent transactions. Everything is computed from real records.
 */
const getSummary = async (userId, query = {}) => {
  const filter = buildExpenseFilter(userId, query);

  // Default period: earliest expense -> today (so charts always have context).
  const to = query.to ? endOfDay(new Date(query.to)) : endOfDay(new Date());
  let from;
  if (query.from) {
    from = startOfDay(new Date(query.from));
  } else {
    const earliest = await getEarliestDate(userId);
    from = startOfDay(earliest || to);
  }

  const periodFilter = { ...filter, date: { ...(filter.date || {}), $gte: from, $lte: to } };

  const [facet] = await Expense.aggregate([
    { $match: periodFilter },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: '$amount' },
              count: { $sum: 1 },
              days: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: '$date' } } }
            }
          }
        ],
        byCategory: [
          { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
          { $sort: { total: -1 } }
        ]
      }
    }
  ]);

  const totals = facet?.totals?.[0] || { total: 0, count: 0, days: [] };
  const byCategory = (facet?.byCategory || []).map((c) => ({ category: c._id, total: c.total, count: c.count }));

  // Calendar-month and today totals (independent of the selected period).
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = startOfDay(now);

  const [monthAgg, todayAgg] = await Promise.all([
    Expense.aggregate([
      { $match: { userId: toObjectId(userId), date: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]),
    Expense.aggregate([
      { $match: { userId: toObjectId(userId), date: { $gte: todayStart } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ])
  ]);

  const recent = await Expense.find({ userId: toObjectId(userId) })
    .sort({ date: -1, createdAt: -1 })
    .limit(6)
    .lean();

  const daysInPeriod = Math.max(1, Math.round((to - from) / DAY_MS) + 1);
  const activeDays = totals.days.length || 1;

  return {
    period: { from, to },
    totalExpenses: Number(totals.total.toFixed(2)),
    transactionCount: totals.count,
    averageDaily: Number((totals.total / daysInPeriod).toFixed(2)),
    averageActiveDay: Number((totals.total / activeDays).toFixed(2)),
    daysInPeriod,
    currentMonth: {
      total: Number(((monthAgg[0]?.total) || 0).toFixed(2)),
      count: monthAgg[0]?.count || 0,
      month: now.getMonth() + 1,
      year: now.getFullYear()
    },
    today: {
      total: Number(((todayAgg[0]?.total) || 0).toFixed(2)),
      count: todayAgg[0]?.count || 0
    },
    highestCategory: byCategory[0] ? { ...byCategory[0] } : null,
    byCategory,
    recentTransactions: recent
  };
};

/** Category breakdown with share percentages for the selected period. */
const getCategoryBreakdown = async (userId, query = {}) => {
  const filter = buildExpenseFilter(userId, query);
  const rows = await Expense.aggregate([
    { $match: filter },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } }
  ]);

  const grandTotal = rows.reduce((s, r) => s + r.total, 0);
  return {
    total: Number(grandTotal.toFixed(2)),
    count: rows.reduce((s, r) => s + r.count, 0),
    categories: rows.map((r) => ({
      category: r._id,
      total: Number(r.total.toFixed(2)),
      count: r.count,
      percentage: grandTotal > 0 ? Number(((r.total / grandTotal) * 100).toFixed(1)) : 0
    }))
  };
};

/** Format a date as the grouping key for a given granularity. */
const bucketKey = (date, granularity) => {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  if (granularity === 'monthly') return `${y}-${m}`;
  if (granularity === 'weekly') {
    // ISO week key
    const tmp = new Date(Date.UTC(y, d.getMonth(), d.getDate()));
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const isoYear = tmp.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const week = Math.ceil(((tmp - yearStart) / DAY_MS + 1) / 7);
    return `${isoYear}-W${String(week).padStart(2, '0')}`;
  }
  return `${y}-${m}-${day}`;
};

/** Next bucket start used for dense (gap-free) time series. */
const nextBucket = (cursor, granularity) => {
  const d = new Date(cursor);
  if (granularity === 'monthly') return new Date(d.getFullYear(), d.getMonth() + 1, 1);
  if (granularity === 'weekly') return new Date(d.getTime() + 7 * DAY_MS);
  return new Date(d.getTime() + DAY_MS);
};

/** Spending time series (daily | weekly | monthly), zero-filled. */
const getTrends = async (userId, query = {}) => {
  const granularity = ['daily', 'weekly', 'monthly'].includes(query.granularity) ? query.granularity : 'daily';
  const filter = buildExpenseFilter(userId, query);

  const to = query.to ? endOfDay(new Date(query.to)) : endOfDay(new Date());
  let from;
  if (query.from) {
    from = startOfDay(new Date(query.from));
  } else {
    // Sensible default window per granularity.
    const earliest = await getEarliestDate(userId);
    const d = new Date(to);
    if (granularity === 'monthly') d.setMonth(d.getMonth() - 11);
    else if (granularity === 'weekly') d.setDate(d.getDate() - 83);
    else d.setDate(d.getDate() - 29);
    from = startOfDay(earliest && earliest < d ? earliest : d);
  }

  const filterWithRange = { ...filter, date: { ...(filter.date || {}), $gte: from, $lte: to } };

  const rows = await Expense.aggregate([
    { $match: filterWithRange },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        total: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  const byBucket = new Map();
  for (const r of rows) {
    const key = bucketKey(new Date(r._id + 'T00:00:00'), granularity);
    const prev = byBucket.get(key) || { total: 0, count: 0 };
    byBucket.set(key, { total: prev.total + r.total, count: prev.count + r.count });
  }

  // Zero-fill the series so charts show gaps honestly.
  const series = [];
  let cursor = new Date(from);
  const guard = 4000;
  let i = 0;
  while (cursor <= to && i < guard) {
    const key = bucketKey(cursor, granularity);
    const entry = byBucket.get(key) || { total: 0, count: 0 };
    series.push({ period: key, total: Number(entry.total.toFixed(2)), count: entry.count });
    cursor = nextBucket(cursor, granularity);
    i += 1;
  }

  return {
    granularity,
    period: { from, to },
    total: Number(series.reduce((s, p) => s + p.total, 0).toFixed(2)),
    series
  };
};

/** Monthly comparison report + top categories for the selected period. */
const getReport = async (userId, query = {}) => {
  const filter = buildExpenseFilter(userId, query);

  const to = query.to ? endOfDay(new Date(query.to)) : endOfDay(new Date());
  let from;
  if (query.from) {
    from = startOfDay(new Date(query.from));
  } else {
    const d = new Date(to);
    d.setMonth(d.getMonth() - 11);
    from = startOfDay(d);
  }
  const filterWithRange = { ...filter, date: { ...(filter.date || {}), $gte: from, $lte: to } };

  const [totalsAgg, monthlyAgg, byCategory, topDayAgg] = await Promise.all([
    Expense.aggregate([
      { $match: filterWithRange },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 }, days: { $addToSet: { $dateToString: { format: '%Y-%m-%d', date: '$date' } } } } }
    ]),
    Expense.aggregate([
      { $match: filterWithRange },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Expense.aggregate([
      { $match: filterWithRange },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]),
    Expense.aggregate([
      { $match: filterWithRange },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { total: -1 } },
      { $limit: 1 }
    ])
  ]);

  const totals = totalsAgg[0] || { total: 0, count: 0, days: [] };
  const days = Math.max(1, Math.round((to - from) / DAY_MS) + 1);

  // Month-over-month change on the last two months present in the window.
  let monthlyChange = null;
  if (monthlyAgg.length >= 2) {
    const prev = monthlyAgg[monthlyAgg.length - 2].total;
    const curr = monthlyAgg[monthlyAgg.length - 1].total;
    monthlyChange = {
      previousMonth: monthlyAgg[monthlyAgg.length - 2]._id,
      currentMonth: monthlyAgg[monthlyAgg.length - 1]._id,
      previousTotal: Number(prev.toFixed(2)),
      currentTotal: Number(curr.toFixed(2)),
      changeAmount: Number((curr - prev).toFixed(2)),
      changePercentage: prev > 0 ? Number((((curr - prev) / prev) * 100).toFixed(1)) : null
    };
  }

  const grandTotal = byCategory.reduce((s, r) => s + r.total, 0);

  return {
    period: { from, to },
    total: Number(totals.total.toFixed(2)),
    count: totals.count,
    averageDaily: Number((totals.total / days).toFixed(2)),
    activeDays: totals.days.length,
    daysInPeriod: days,
    monthly: monthlyAgg.map((m) => ({ month: m._id, total: Number(m.total.toFixed(2)), count: m.count })),
    monthlyChange,
    topCategories: byCategory.slice(0, 5).map((c) => ({
      category: c._id,
      total: Number(c.total.toFixed(2)),
      count: c.count,
      percentage: grandTotal > 0 ? Number(((c.total / grandTotal) * 100).toFixed(1)) : 0
    })),
    highestDay: topDayAgg[0]
      ? { date: topDayAgg[0]._id, total: Number(topDayAgg[0].total.toFixed(2)), count: topDayAgg[0].count }
      : null
  };
};

module.exports = {
  buildExpenseFilter,
  getSummary,
  getCategoryBreakdown,
  getTrends,
  getReport,
  getEarliestDate,
  startOfDay,
  endOfDay,
  monthRange
};
