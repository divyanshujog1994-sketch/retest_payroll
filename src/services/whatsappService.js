const twilio = require('twilio');
const fs = require('fs');

class WhatsAppService {
  constructor() {
    this.client = null;
    this.initialized = false;
  }

  /**
   * Initialize Twilio client
   */
  initialize() {
    if (!this.initialized) {
      try {
        this.client = twilio(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
        this.initialized = true;
        console.log('WhatsApp service initialized');
      } catch (error) {
        console.error('Error initializing WhatsApp service:', error);
      }
    }
  }

  /**
   * Send salary slip via WhatsApp
   */
  async sendSalarySlip(whatsappNumber, workerName, month, year, pdfPath) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.client) {
        throw new Error('WhatsApp service not initialized');
      }

      // Format phone number for WhatsApp (must include country code)
      const formattedNumber = this.formatPhoneNumber(whatsappNumber);

      // Read the PDF file
      if (!fs.existsSync(pdfPath)) {
        throw new Error('Salary slip PDF not found');
      }

      // Prepare message
      const messageBody = `Hello ${workerName},\n\nYour salary slip for ${month} ${year} is ready.\n\nPlease find your salary slip attached.\n\nThank you!`;

      // Send WhatsApp message with media (PDF)
      const message = await this.client.messages.create({
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: `whatsapp:${formattedNumber}`,
        body: messageBody,
        mediaUrl: [pdfPath], // Note: For production, upload to a public URL first
      });

      return {
        success: true,
        messageId: message.sid,
        status: message.status,
      };
    } catch (error) {
      console.error('WhatsApp send error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Send text message via WhatsApp
   */
  async sendTextMessage(whatsappNumber, message) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.client) {
        throw new Error('WhatsApp service not initialized');
      }

      const formattedNumber = this.formatPhoneNumber(whatsappNumber);

      const response = await this.client.messages.create({
        from: `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER}`,
        to: `whatsapp:${formattedNumber}`,
        body: message,
      });

      return {
        success: true,
        messageId: response.sid,
        status: response.status,
      };
    } catch (error) {
      console.error('WhatsApp send error:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Format phone number for WhatsApp
   * Ensures number has country code
   */
  formatPhoneNumber(phoneNumber) {
    // Remove spaces, hyphens, and other non-numeric characters
    let cleaned = phoneNumber.replace(/[^\d+]/g, '');

    // If number doesn't start with +, assume India and add +91
    if (!cleaned.startsWith('+')) {
      // If starts with 91, add +
      if (cleaned.startsWith('91')) {
        cleaned = '+' + cleaned;
      } else {
        // Otherwise add +91
        cleaned = '+91' + cleaned;
      }
    }

    return cleaned;
  }

  /**
   * Send payment confirmation via WhatsApp
   */
  async sendPaymentConfirmation(whatsappNumber, workerName, amount, month, year) {
    const message = `Hello ${workerName},\n\nYour salary of ₹${amount} for ${month} ${year} has been processed successfully.\n\nThe amount will be credited to your account shortly.\n\nThank you!`;

    return await this.sendTextMessage(whatsappNumber, message);
  }

  /**
   * Get message status
   */
  async getMessageStatus(messageId) {
    try {
      if (!this.initialized) {
        this.initialize();
      }

      if (!this.client) {
        throw new Error('WhatsApp service not initialized');
      }

      const message = await this.client.messages(messageId).fetch();

      return {
        success: true,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
      };
    } catch (error) {
      console.error('Error fetching message status:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = new WhatsAppService();
