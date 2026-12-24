const mongoose = require('mongoose');
const { CATEGORIES } = require('../utils/categories');

const expenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [120, 'Title must be at most 120 characters']
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be a positive number'],
      validate: {
        validator: (v) => Number.isFinite(v) && v > 0,
        message: 'Amount must be a valid positive number'
      }
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Category must be one of: ' + CATEGORIES.join(', ') }
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      validate: {
        validator: (v) => v instanceof Date && !Number.isNaN(v.getTime()),
        message: 'Date is not valid'
      }
    },
    note: {
      type: String,
      trim: true,
      maxlength: [500, 'Note must be at most 500 characters'],
      default: ''
    }
  },
  { timestamps: true }
);

// Compound indexes supporting the list/filter/sort queries.
expenseSchema.index({ userId: 1, date: -1 });
expenseSchema.index({ userId: 1, category: 1, date: -1 });
expenseSchema.index({ userId: 1, amount: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
