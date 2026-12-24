const { validationResult } = require('express-validator');

/** Runs after express-validator chains; returns 400 with field details. */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.message }));
  return res.status(400).json({ success: false, message: errors[0].message, errors });
};

module.exports = { validate };
