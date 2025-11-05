const mongoose = require('mongoose');

const payrollItemSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Worker',
    required: true
  },
  workerName: String,
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  month: String,
  year: Number,
  status: {
    type: String,
    enum: ['pending', 'processing', 'paid', 'failed'],
    default: 'pending'
  }
});

const payrollBatchSchema = new mongoose.Schema({
  employerId: {
    type: String,
    required: true,
    index: true
  },
  batchName: {
    type: String,
    trim: true
  },
  items: [payrollItemSchema],
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['draft', 'pending', 'processing', 'completed', 'failed'],
    default: 'draft'
  },
  paymentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  processedAt: Date
});

module.exports = mongoose.model('PayrollBatch', payrollBatchSchema);
