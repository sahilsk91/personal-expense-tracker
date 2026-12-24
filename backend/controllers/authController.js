const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { generateToken } = require('../utils/generateToken');

/** POST /api/auth/register */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) throw new AppError('An account with this email already exists', 409);

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({ name, email, passwordHash });
    const token = generateToken(user._id);

    res.status(201).json({ success: true, message: 'Account created successfully', token, user });
  } catch (err) {
    next(err);
  }
};

/** POST /api/auth/login */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email).toLowerCase() }).select('+passwordHash');
    if (!user) throw new AppError('Invalid email or password', 401);

    const match = await user.comparePassword(password);
    if (!match) throw new AppError('Invalid email or password', 401);

    const token = generateToken(user._id);
    res.json({ success: true, message: 'Logged in successfully', token, user });
  } catch (err) {
    next(err);
  }
};

/** GET /api/auth/me (protected) */
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

module.exports = { register, login, getMe };
