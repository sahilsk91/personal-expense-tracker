/**
 * Development-only seed script.
 * Creates a demo account with ~90 days of realistic expenses and a budget
 * for the current month. Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const { CATEGORIES } = require('../utils/categories');

const DEMO_EMAIL = 'demo@demo.com';
const DEMO_PASSWORD = 'demo1234';

const TITLE_POOL = {
  Food: ['Lunch at campus canteen', 'Breakfast idli', 'Team dinner', 'Pizza with friends', 'Evening snacks'],
  Transport: ['Metro recharge', 'Bus pass', 'Cab to college', 'Petrol refill', 'Bike parking'],
  Shopping: ['Running shoes', 'Hoodie', 'Phone case', 'Desk lamp', 'Notebook set'],
  Education: ['Online course', 'Semester textbooks', 'Printout & binding', 'Lab fee', 'Coding bootcamp'],
  'Bills & Utilities': ['Electricity bill', 'Internet broadband', 'Mobile recharge', 'Water bill', 'Gas cylinder'],
  Healthcare: ['Pharmacy medicine', 'Doctor consultation', 'Gym supplement', 'Dental checkup', 'Vitamin tablets'],
  Entertainment: ['Movie ticket', 'Music subscription', 'Gaming purchase', 'Concert pass', 'Bowling night'],
  Travel: ['Weekend trip fuel', 'Train tickets', 'Hostel booking', 'Flight to home', 'Sightseeing tour'],
  Groceries: ['Weekly groceries', 'Milk & eggs', 'Fruits', 'Rice & dal', 'Household supplies'],
  Other: ['Gift for friend', 'Donation', 'Miscellaneous', 'Laundry service', 'Stationery']
};

const CATEGORY_WEIGHTS = [
  'Food', 'Food', 'Food', 'Groceries', 'Groceries', 'Transport', 'Transport',
  'Shopping', 'Education', 'Bills & Utilities', 'Healthcare', 'Entertainment',
  'Travel', 'Other'
];

const rand = (min, max) => Math.random() * (max - min) + min;
const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const run = async () => {
  await connectDB();

  console.log('Clearing existing data...');
  await Promise.all([User.deleteMany({}), Expense.deleteMany({}), Budget.deleteMany({})]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = await User.create({ name: 'Demo User', email: DEMO_EMAIL, passwordHash });
  console.log(`Created demo user: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);

  const expenses = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let d = 90; d >= 0; d -= 1) {
    const day = new Date(today.getTime() - d * 24 * 60 * 60 * 1000);
    const perDay = Math.random() < 0.15 ? 0 : Math.floor(rand(1, 4)); // some no-spend days
    for (let i = 0; i < perDay; i += 1) {
      const category = pickFrom(CATEGORY_WEIGHTS);
      const date = new Date(day);
      date.setHours(Math.floor(rand(7, 21)), Math.floor(rand(0, 59)), 0, 0);
      expenses.push({
        userId: user._id,
        title: pickFrom(TITLE_POOL[category]),
        amount: Number(rand(30, 2500).toFixed(2)),
        category,
        date,
        note: Math.random() < 0.3 ? 'Seeded sample record' : ''
      });
    }
  }

  await Expense.insertMany(expenses);
  console.log(`Inserted ${expenses.length} expenses across the last 90 days`);

  const month = today.getMonth() + 1;
  const year = today.getFullYear();
  const categoryBudgets = { Food: 8000, Transport: 4000, Shopping: 6000, Groceries: 5000, Entertainment: 3000 };
  await Budget.create({ userId: user._id, month, year, totalBudget: 30000, categoryBudgets });
  console.log(`Created a sample budget for ${year}-${String(month).padStart(2, '0')}`);

  await mongoose.disconnect();
  console.log('Seed complete.');
};

run().catch(async (err) => {
  console.error('Seed failed:', err);
  try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
  process.exit(1);
});
