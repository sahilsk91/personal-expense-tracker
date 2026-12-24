const rateLimit = require('express-rate-limit');

/** Limits authentication attempts to slow down brute-force attacks. */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts, please try again after 15 minutes' }
});

module.exports = { authLimiter };
