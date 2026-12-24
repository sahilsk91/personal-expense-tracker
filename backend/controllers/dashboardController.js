const { getSummary } = require('../services/analyticsService');

/** GET /api/dashboard/summary?from=&to=&category= */
const summary = async (req, res, next) => {
  try {
    const data = await getSummary(req.user._id, req.query);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
};

module.exports = { summary };
