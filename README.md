# Payroll Management Backend API

A comprehensive backend system for managing worker payroll with Razorpay payment integration and WhatsApp notifications for salary slips.

## Features

- 🏢 **Worker Management**: Add, update, and manage worker information
- 💰 **Batch Payroll Processing**: Create and process payroll for multiple workers at once
- 💳 **Razorpay Integration**: Secure payment processing with Razorpay
- 📄 **Auto-generate Salary Slips**: Automatically create PDF salary slips
- 📱 **WhatsApp Notifications**: Send salary slips directly to workers via WhatsApp
- 💾 **Database Storage**: All data stored securely in MongoDB

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Razorpay** - Payment processing
- **Twilio** - WhatsApp messaging
- **PDFKit** - PDF generation

## Installation

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4 or higher)
- Razorpay account
- Twilio account with WhatsApp enabled

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd retest_payroll
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
   - Set MongoDB connection string
   - Add Razorpay API keys
   - Add Twilio credentials
   - Configure other settings

5. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000` (or the port specified in .env)

## API Endpoints

### Worker Management

#### Create Worker
```http
POST /api/workers
Content-Type: application/json

{
  "name": "John Doe",
  "phoneNumber": "+919876543210",
  "whatsappNumber": "+919876543210",
  "designation": "Worker",
  "employerId": "employer123",
  "bankDetails": {
    "accountNumber": "1234567890",
    "ifscCode": "SBIN0001234",
    "bankName": "State Bank of India",
    "accountHolderName": "John Doe"
  }
}
```

#### Get All Workers
```http
GET /api/workers?employerId=employer123
```

#### Get Worker by ID
```http
GET /api/workers/:id
```

#### Update Worker
```http
PUT /api/workers/:id
Content-Type: application/json

{
  "name": "John Doe Updated",
  "designation": "Senior Worker"
}
```

#### Delete Worker (Soft Delete)
```http
DELETE /api/workers/:id
```

### Payroll Management

#### Create Payroll Batch
```http
POST /api/payroll/batch
Content-Type: application/json

{
  "employerId": "employer123",
  "batchName": "January 2024 Payroll",
  "items": [
    {
      "workerId": "worker_id_1",
      "amount": 15000,
      "month": "January",
      "year": 2024
    },
    {
      "workerId": "worker_id_2",
      "amount": 18000,
      "month": "January",
      "year": 2024
    }
  ]
}
```

#### Get All Payroll Batches
```http
GET /api/payroll/batches?employerId=employer123
```

#### Initialize Payment
```http
POST /api/payroll/initialize-payment
Content-Type: application/json

{
  "batchId": "batch_id_here"
}
```

Response:
```json
{
  "success": true,
  "message": "Payment initialized successfully",
  "data": {
    "orderId": "order_xxxxx",
    "amount": 33000,
    "currency": "INR",
    "paymentId": "payment_id"
  }
}
```

#### Verify Payment and Process Payroll
```http
POST /api/payroll/verify-payment
Content-Type: application/json

{
  "paymentId": "payment_id",
  "razorpayPaymentId": "pay_xxxxx",
  "razorpayOrderId": "order_xxxxx",
  "razorpaySignature": "signature_xxxxx"
}
```

This endpoint will:
1. Verify the Razorpay payment signature
2. Update payment status
3. Generate salary slips for all workers
4. Send salary slips via WhatsApp

#### Get Payment History
```http
GET /api/payroll/payment-history?employerId=employer123
```

#### Get Salary Slips
```http
GET /api/payroll/salary-slips?employerId=employer123
# OR
GET /api/payroll/salary-slips?workerId=worker_id
```

### Health Check
```http
GET /health
```

## Payment Flow

1. **Create Workers**: Add workers with their details including WhatsApp numbers
2. **Create Payroll Batch**: Create a batch with worker IDs and salary amounts
3. **Initialize Payment**: Get Razorpay order details
4. **Process Payment**: Use Razorpay SDK in your mobile app to collect payment
5. **Verify Payment**: Send payment details to backend for verification
6. **Auto-process**: Backend automatically:
   - Generates salary slip PDFs
   - Creates salary slip records
   - Sends PDFs to workers via WhatsApp

## Database Models

### Worker
- name, phoneNumber, whatsappNumber, designation
- employerId, bankDetails
- isActive, timestamps

### PayrollBatch
- employerId, batchName
- items (array of worker salaries)
- totalAmount, status
- paymentId, timestamps

### Payment
- employerId, batchId
- amount, currency
- razorpayOrderId, razorpayPaymentId
- status, timestamps

### SalarySlip
- workerId, batchId, employerId
- month, year, amount
- pdfPath, whatsappSent
- timestamps

## Configuration Guide

### Razorpay Setup

1. Sign up at [Razorpay](https://razorpay.com/)
2. Go to Settings > API Keys
3. Generate API keys and add to `.env`
4. For payouts, enable Razorpay X

### Twilio WhatsApp Setup

1. Sign up at [Twilio](https://www.twilio.com/)
2. Enable WhatsApp Business API
3. Get your Account SID and Auth Token
4. Configure WhatsApp sender number
5. Add credentials to `.env`

**Note**: For production WhatsApp integration, you'll need to:
- Complete Twilio WhatsApp Business verification
- Use publicly accessible URLs for media files
- Consider using a CDN for PDF storage

### MongoDB Setup

**Local MongoDB:**
```bash
# Install MongoDB
# Start MongoDB service
mongod

# Update .env
MONGODB_URI=mongodb://localhost:27017/payroll_app
```

**MongoDB Atlas (Cloud):**
1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Get connection string
4. Update `.env` with connection string

## Mobile App Integration

### Android/iOS Integration Steps

1. **Initialize Payment**:
   - Call `/api/payroll/initialize-payment` to get Razorpay order
   - Receive `orderId`, `amount`, `currency`

2. **Process Payment**:
   - Use Razorpay SDK in your mobile app
   - Show payment UI to user
   - Collect payment details

3. **Verify Payment**:
   - After successful payment, Razorpay returns payment details
   - Send to `/api/payroll/verify-payment`
   - Backend verifies and processes payroll

### Example React Native Code

```javascript
import RazorpayCheckout from 'react-native-razorpay';

// Initialize payment
const response = await fetch('http://your-api/api/payroll/initialize-payment', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ batchId: 'batch_id' })
});

const { data } = await response.json();

// Open Razorpay checkout
const options = {
  key: 'your_razorpay_key_id',
  amount: data.amount * 100,
  currency: data.currency,
  order_id: data.orderId,
  name: 'Payroll Payment',
  description: 'Salary payment for workers'
};

RazorpayCheckout.open(options)
  .then(async (payment) => {
    // Verify payment
    await fetch('http://your-api/api/payroll/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId: data.paymentId,
        razorpayPaymentId: payment.razorpay_payment_id,
        razorpayOrderId: payment.razorpay_order_id,
        razorpaySignature: payment.razorpay_signature
      })
    });
  })
  .catch((error) => {
    console.error('Payment failed:', error);
  });
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

Common HTTP status codes:
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `404`: Not Found
- `500`: Internal Server Error

## Security Considerations

- Keep `.env` file secure and never commit it
- Use HTTPS in production
- Implement authentication/authorization middleware
- Validate all input data
- Use rate limiting
- Implement proper CORS settings
- Regularly update dependencies

## Development

### Project Structure
```
retest_payroll/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   └── server.js        # Main server file
├── uploads/             # Generated PDFs (auto-created)
├── .env                 # Environment variables
├── .env.example         # Environment template
├── package.json         # Dependencies
└── README.md           # Documentation
```

### Adding Features

To add new features:
1. Create model in `src/models/`
2. Create controller in `src/controllers/`
3. Create routes in `src/routes/`
4. Register routes in `src/server.js`

## Testing

You can test the API using:
- Postman
- cURL
- Thunder Client (VS Code extension)

Import the endpoints from this README into your testing tool.

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check connection string in `.env`
- Verify network access for MongoDB Atlas

### Razorpay Issues
- Verify API keys are correct
- Check if test/live mode matches your keys
- Ensure webhook URLs are configured (if using)

### WhatsApp Issues
- Verify Twilio credentials
- Check WhatsApp number format (+91xxxxxxxxxx)
- For production, ensure business verification is complete
- Media URLs must be publicly accessible

### PDF Generation Issues
- Ensure write permissions for uploads directory
- Check disk space

## Production Deployment

### Environment Variables
- Set `NODE_ENV=production`
- Use production database URL
- Use production Razorpay keys
- Configure proper CORS settings

### Recommendations
- Use a process manager (PM2)
- Set up logging (Winston, Morgan)
- Implement monitoring (New Relic, Datadog)
- Use a CDN for static files
- Set up automated backups
- Implement rate limiting
- Add authentication middleware

### Example PM2 Setup
```bash
npm install -g pm2
pm2 start src/server.js --name payroll-api
pm2 startup
pm2 save
```

## License

ISC

## Support

For issues and questions, please create an issue in the repository.
