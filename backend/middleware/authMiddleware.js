const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protects routes: verifies the Bearer JWT and attaches the authenticated
 * user document (without the password hash) to req.user.
 * The user identity ALWAYS comes from the verified token, never from the body.
 */
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized: missing access token' });
    }

    const token = header.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      const msg =
        err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Not authorized: invalid token';
      return res.status(401).json({ success: false, message: msg });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authorized: user no longer exists' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = { protect };
