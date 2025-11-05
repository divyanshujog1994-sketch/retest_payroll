const express = require('express');
const router = express.Router();
const payrollController = require('../controllers/payrollController');

// Payroll routes
router.post('/batch', payrollController.createPayrollBatch);
router.get('/batches', payrollController.getPayrollBatches);
router.post('/initialize-payment', payrollController.initializePayment);
router.post('/verify-payment', payrollController.verifyAndProcessPayment);
router.get('/payment-history', payrollController.getPaymentHistory);
router.get('/salary-slips', payrollController.getSalarySlips);

module.exports = router;
