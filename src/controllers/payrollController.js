const PayrollBatch = require('../models/PayrollBatch');
const Payment = require('../models/Payment');
const SalarySlip = require('../models/SalarySlip');
const Worker = require('../models/Worker');
const razorpayService = require('../services/razorpayService');
const pdfService = require('../services/pdfService');
const whatsappService = require('../services/whatsappService');
const moment = require('moment');

/**
 * Create a new payroll batch
 */
exports.createPayrollBatch = async (req, res) => {
  try {
    const { employerId, batchName, items } = req.body;

    // Validate required fields
    if (!employerId || !items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Employer ID and at least one payroll item are required',
      });
    }

    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);

    // Enrich items with worker names
    const enrichedItems = await Promise.all(
      items.map(async (item) => {
        const worker = await Worker.findById(item.workerId);
        return {
          ...item,
          workerName: worker ? worker.name : 'Unknown',
          month: item.month || moment().format('MMMM'),
          year: item.year || moment().year(),
        };
      })
    );

    const batch = new PayrollBatch({
      employerId,
      batchName: batchName || `Batch ${moment().format('MMM YYYY')}`,
      items: enrichedItems,
      totalAmount,
      status: 'pending',
    });

    await batch.save();

    res.status(201).json({
      success: true,
      message: 'Payroll batch created successfully',
      data: batch,
    });
  } catch (error) {
    console.error('Error creating payroll batch:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating payroll batch',
      error: error.message,
    });
  }
};

/**
 * Get all payroll batches for an employer
 */
exports.getPayrollBatches = async (req, res) => {
  try {
    const { employerId } = req.query;

    if (!employerId) {
      return res.status(400).json({
        success: false,
        message: 'Employer ID is required',
      });
    }

    const batches = await PayrollBatch.find({ employerId })
      .sort({ createdAt: -1 })
      .populate('paymentId');

    res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    console.error('Error fetching payroll batches:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payroll batches',
      error: error.message,
    });
  }
};

/**
 * Initialize payment for a batch (create Razorpay order)
 */
exports.initializePayment = async (req, res) => {
  try {
    const { batchId } = req.body;

    if (!batchId) {
      return res.status(400).json({
        success: false,
        message: 'Batch ID is required',
      });
    }

    const batch = await PayrollBatch.findById(batchId);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    if (batch.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Batch already processed',
      });
    }

    // Create Razorpay order
    const orderResult = await razorpayService.createOrder(
      batch.totalAmount,
      'INR',
      `batch_${batchId}`,
      {
        batchId: batchId.toString(),
        employerId: batch.employerId,
      }
    );

    if (!orderResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Error creating Razorpay order',
        error: orderResult.error,
      });
    }

    // Create payment record
    const payment = new Payment({
      employerId: batch.employerId,
      batchId: batch._id,
      amount: batch.totalAmount,
      razorpayOrderId: orderResult.order.id,
      status: 'created',
    });

    await payment.save();

    // Update batch
    batch.paymentId = payment._id;
    batch.status = 'pending';
    await batch.save();

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        orderId: orderResult.order.id,
        amount: batch.totalAmount,
        currency: 'INR',
        paymentId: payment._id,
      },
    });
  } catch (error) {
    console.error('Error initializing payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error initializing payment',
      error: error.message,
    });
  }
};

/**
 * Verify payment and process payroll
 */
exports.verifyAndProcessPayment = async (req, res) => {
  try {
    const { paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = req.body;

    if (!paymentId || !razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
      return res.status(400).json({
        success: false,
        message: 'All payment details are required',
      });
    }

    // Verify signature
    const isValid = razorpayService.verifyPaymentSignature(
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature
    );

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature',
      });
    }

    // Update payment record
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found',
      });
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'captured';
    payment.paidAt = new Date();
    await payment.save();

    // Update batch
    const batch = await PayrollBatch.findById(payment.batchId);
    batch.status = 'processing';
    await batch.save();

    // Process each worker's salary
    const results = await processWorkerSalaries(batch);

    // Update batch status
    batch.status = 'completed';
    batch.processedAt = new Date();
    await batch.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified and payroll processed successfully',
      data: {
        batch,
        results,
      },
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: error.message,
    });
  }
};

/**
 * Process individual worker salaries
 */
async function processWorkerSalaries(batch) {
  const results = [];

  for (const item of batch.items) {
    try {
      const worker = await Worker.findById(item.workerId);

      if (!worker) {
        results.push({
          workerId: item.workerId,
          success: false,
          error: 'Worker not found',
        });
        continue;
      }

      // Generate salary slip PDF
      const pdfResult = await pdfService.generateSalarySlip(worker, {
        amount: item.amount,
        month: item.month,
        year: item.year,
      });

      if (!pdfResult.success) {
        results.push({
          workerId: item.workerId,
          workerName: worker.name,
          success: false,
          error: 'Failed to generate PDF',
        });
        continue;
      }

      // Create salary slip record
      const salarySlip = new SalarySlip({
        workerId: worker._id,
        batchId: batch._id,
        employerId: batch.employerId,
        month: item.month,
        year: item.year,
        amount: item.amount,
        pdfPath: pdfResult.filePath,
      });

      await salarySlip.save();

      // Send via WhatsApp
      const whatsappResult = await whatsappService.sendSalarySlip(
        worker.whatsappNumber,
        worker.name,
        item.month,
        item.year,
        pdfResult.filePath
      );

      if (whatsappResult.success) {
        salarySlip.whatsappSent = true;
        salarySlip.whatsappSentAt = new Date();
        salarySlip.whatsappMessageId = whatsappResult.messageId;
        await salarySlip.save();
      }

      results.push({
        workerId: item.workerId,
        workerName: worker.name,
        success: true,
        pdfGenerated: pdfResult.success,
        whatsappSent: whatsappResult.success,
      });
    } catch (error) {
      console.error(`Error processing salary for worker ${item.workerId}:`, error);
      results.push({
        workerId: item.workerId,
        success: false,
        error: error.message,
      });
    }
  }

  return results;
}

/**
 * Get payment history
 */
exports.getPaymentHistory = async (req, res) => {
  try {
    const { employerId } = req.query;

    if (!employerId) {
      return res.status(400).json({
        success: false,
        message: 'Employer ID is required',
      });
    }

    const payments = await Payment.find({ employerId })
      .sort({ createdAt: -1 })
      .populate('batchId');

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history',
      error: error.message,
    });
  }
};

/**
 * Get salary slips
 */
exports.getSalarySlips = async (req, res) => {
  try {
    const { employerId, workerId } = req.query;

    const query = {};
    if (employerId) query.employerId = employerId;
    if (workerId) query.workerId = workerId;

    const salarySlips = await SalarySlip.find(query)
      .sort({ createdAt: -1 })
      .populate('workerId')
      .populate('batchId');

    res.status(200).json({
      success: true,
      count: salarySlips.length,
      data: salarySlips,
    });
  } catch (error) {
    console.error('Error fetching salary slips:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching salary slips',
      error: error.message,
    });
  }
};
