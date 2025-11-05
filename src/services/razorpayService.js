const Razorpay = require('razorpay');
const crypto = require('crypto');

class RazorpayService {
  constructor() {
    this.razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  /**
   * Create a Razorpay order for batch payment
   */
  async createOrder(amount, currency = 'INR', receipt, notes = {}) {
    try {
      const options = {
        amount: Math.round(amount * 100), // Razorpay expects amount in paise
        currency,
        receipt,
        notes,
      };

      const order = await this.razorpay.orders.create(options);
      return {
        success: true,
        order,
      };
    } catch (error) {
      console.error('Razorpay order creation error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Verify Razorpay payment signature
   */
  verifyPaymentSignature(orderId, paymentId, signature) {
    try {
      const body = orderId + '|' + paymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      return expectedSignature === signature;
    } catch (error) {
      console.error('Signature verification error:', error);
      return false;
    }
  }

  /**
   * Get payment details
   */
  async getPayment(paymentId) {
    try {
      const payment = await this.razorpay.payments.fetch(paymentId);
      return {
        success: true,
        payment,
      };
    } catch (error) {
      console.error('Razorpay payment fetch error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Capture payment (if authorized)
   */
  async capturePayment(paymentId, amount) {
    try {
      const capture = await this.razorpay.payments.capture(
        paymentId,
        Math.round(amount * 100), // Amount in paise
        'INR'
      );
      return {
        success: true,
        capture,
      };
    } catch (error) {
      console.error('Razorpay payment capture error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Create payout/transfer to worker's account (requires Razorpay X)
   */
  async createPayout(accountNumber, ifsc, amount, name, purpose = 'salary') {
    try {
      // Note: This requires Razorpay X setup
      const payout = await this.razorpay.payouts.create({
        account_number: process.env.RAZORPAY_ACCOUNT_NUMBER,
        amount: Math.round(amount * 100),
        currency: 'INR',
        mode: 'IMPS',
        purpose: purpose,
        fund_account: {
          account_type: 'bank_account',
          bank_account: {
            name: name,
            ifsc: ifsc,
            account_number: accountNumber,
          },
        },
        queue_if_low_balance: true,
        reference_id: `payout_${Date.now()}`,
      });

      return {
        success: true,
        payout,
      };
    } catch (error) {
      console.error('Razorpay payout error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = new RazorpayService();
