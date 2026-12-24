const mongoose = require('mongoose');
const { CATEGORIES } = require('../utils/categories');

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    month: {
      type: Number,
      required: [true, 'Month is required'],
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12'],
      validate: {
        validator: Number.isInteger,
        message: 'Month must be an integer'
      }
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2000, 'Year must be 2000 or later'],
      max: [2100, 'Year must be 2100 or earlier'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer'
      }
    },
    totalBudget: {
      type: Number,
      required: [true, 'Total budget is required'],
      min: [0, 'Total budget cannot be negative']
    },
    categoryBudgets: {
      type: Map,
      of: {
        type: Number,
        min: [0, 'Category budget cannot be negative']
      },
      default: {}
    }
  },
  { timestamps: true }
);

// One budget document per user per month.
budgetSchema.index({ userId: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
