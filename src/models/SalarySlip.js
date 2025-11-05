const mongoose = require('mongoose');

const salarySlipSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Worker',
    required: true
  },
  batchId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PayrollBatch',
    required: true
  },
  employerId: {
    type: String,
    required: true,
    index: true
  },
  month: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  pdfUrl: String,
  pdfPath: String,
  whatsappSent: {
    type: Boolean,
    default: false
  },
  whatsappSentAt: Date,
  whatsappMessageId: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('SalarySlip', salarySlipSchema);
