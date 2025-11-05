# API Documentation

Base URL: `http://localhost:3000`

## Quick Start Example

### 1. Create a Worker

```bash
curl -X POST http://localhost:3000/api/workers \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Rajesh Kumar",
    "phoneNumber": "+919876543210",
    "whatsappNumber": "+919876543210",
    "designation": "House Helper",
    "employerId": "emp_001",
    "bankDetails": {
      "accountNumber": "123456789012",
      "ifscCode": "SBIN0001234",
      "bankName": "State Bank of India",
      "accountHolderName": "Rajesh Kumar"
    }
  }'
```

Response:
```json
{
  "success": true,
  "message": "Worker created successfully",
  "data": {
    "_id": "65abc123def456...",
    "name": "Rajesh Kumar",
    "phoneNumber": "+919876543210",
    "whatsappNumber": "+919876543210",
    "designation": "House Helper",
    "employerId": "emp_001",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### 2. Get All Workers

```bash
curl http://localhost:3000/api/workers?employerId=emp_001
```

### 3. Create Payroll Batch

```bash
curl -X POST http://localhost:3000/api/payroll/batch \
  -H "Content-Type: application/json" \
  -d '{
    "employerId": "emp_001",
    "batchName": "January 2024 Salaries",
    "items": [
      {
        "workerId": "65abc123def456...",
        "amount": 15000,
        "month": "January",
        "year": 2024
      }
    ]
  }'
```

Response:
```json
{
  "success": true,
  "message": "Payroll batch created successfully",
  "data": {
    "_id": "65xyz789abc123...",
    "employerId": "emp_001",
    "batchName": "January 2024 Salaries",
    "items": [
      {
        "workerId": "65abc123def456...",
        "workerName": "Rajesh Kumar",
        "amount": 15000,
        "month": "January",
        "year": 2024,
        "status": "pending"
      }
    ],
    "totalAmount": 15000,
    "status": "pending"
  }
}
```

### 4. Initialize Payment

```bash
curl -X POST http://localhost:3000/api/payroll/initialize-payment \
  -H "Content-Type: application/json" \
  -d '{
    "batchId": "65xyz789abc123..."
  }'
```

Response:
```json
{
  "success": true,
  "message": "Payment initialized successfully",
  "data": {
    "orderId": "order_MnKLmNoPqRsT12",
    "amount": 15000,
    "currency": "INR",
    "paymentId": "65payment123..."
  }
}
```

### 5. Verify Payment (After Razorpay Payment)

```bash
curl -X POST http://localhost:3000/api/payroll/verify-payment \
  -H "Content-Type: application/json" \
  -d '{
    "paymentId": "65payment123...",
    "razorpayPaymentId": "pay_MnKLmNoPqRsT12",
    "razorpayOrderId": "order_MnKLmNoPqRsT12",
    "razorpaySignature": "abc123signature..."
  }'
```

Response:
```json
{
  "success": true,
  "message": "Payment verified and payroll processed successfully",
  "data": {
    "batch": {
      "_id": "65xyz789abc123...",
      "status": "completed",
      "processedAt": "2024-01-15T11:00:00.000Z"
    },
    "results": [
      {
        "workerId": "65abc123def456...",
        "workerName": "Rajesh Kumar",
        "success": true,
        "pdfGenerated": true,
        "whatsappSent": true
      }
    ]
  }
}
```

## Complete API Reference

### Workers API

#### POST /api/workers
Create a new worker

**Request Body:**
```json
{
  "name": "string (required)",
  "phoneNumber": "string (required)",
  "whatsappNumber": "string (required)",
  "designation": "string (optional)",
  "employerId": "string (required)",
  "bankDetails": {
    "accountNumber": "string",
    "ifscCode": "string",
    "bankName": "string",
    "accountHolderName": "string"
  }
}
```

#### GET /api/workers?employerId=xxx
Get all workers for an employer

**Query Parameters:**
- `employerId` (required): The employer's ID

#### GET /api/workers/:id
Get a single worker by ID

#### PUT /api/workers/:id
Update a worker

**Request Body:** Any worker fields to update

#### DELETE /api/workers/:id
Soft delete a worker (sets isActive to false)

---

### Payroll API

#### POST /api/payroll/batch
Create a new payroll batch

**Request Body:**
```json
{
  "employerId": "string (required)",
  "batchName": "string (optional)",
  "items": [
    {
      "workerId": "string (required)",
      "amount": "number (required)",
      "month": "string (optional, defaults to current month)",
      "year": "number (optional, defaults to current year)"
    }
  ]
}
```

#### GET /api/payroll/batches?employerId=xxx
Get all payroll batches for an employer

**Query Parameters:**
- `employerId` (required): The employer's ID

#### POST /api/payroll/initialize-payment
Initialize Razorpay payment for a batch

**Request Body:**
```json
{
  "batchId": "string (required)"
}
```

**Response:**
Returns Razorpay order details to be used in mobile app

#### POST /api/payroll/verify-payment
Verify Razorpay payment and process payroll

**Request Body:**
```json
{
  "paymentId": "string (required)",
  "razorpayPaymentId": "string (required)",
  "razorpayOrderId": "string (required)",
  "razorpaySignature": "string (required)"
}
```

**Processing:**
1. Verifies Razorpay signature
2. Updates payment status
3. Generates salary slip PDFs
4. Sends PDFs via WhatsApp
5. Updates batch status to completed

#### GET /api/payroll/payment-history?employerId=xxx
Get payment history for an employer

**Query Parameters:**
- `employerId` (required): The employer's ID

#### GET /api/payroll/salary-slips
Get salary slips

**Query Parameters:**
- `employerId` (optional): Filter by employer
- `workerId` (optional): Filter by worker

---

## Error Responses

All endpoints return errors in this format:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

**HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (missing or invalid parameters)
- `404` - Not Found
- `500` - Internal Server Error

## Testing with Postman

1. Import this collection into Postman
2. Set base URL as environment variable: `{{base_url}} = http://localhost:3000`
3. Create workers first
4. Note the worker IDs from responses
5. Create payroll batch with worker IDs
6. Initialize payment
7. For testing, you can use Razorpay test mode

## Testing Tips

### Test Razorpay Cards (Test Mode)

**Successful Payment:**
- Card: 4111 1111 1111 1111
- CVV: Any 3 digits
- Expiry: Any future date

**Failed Payment:**
- Card: 4111 1111 1111 1112

**International Card:**
- Card: 5104 0600 0000 0008

### WhatsApp Testing

For WhatsApp testing:
1. Use Twilio Sandbox initially
2. Send "join <sandbox-code>" to the Twilio WhatsApp number
3. Your number will be added to sandbox
4. Test sending messages

**Production:**
- Complete Twilio WhatsApp Business verification
- Update WhatsApp number in .env
- Ensure PDF URLs are publicly accessible

## Mobile App Integration Flow

```
Mobile App
    |
    | 1. Create workers (POST /api/workers)
    |
    v
Backend stores worker data
    |
    | 2. Create batch (POST /api/payroll/batch)
    |
    v
Backend creates batch
    |
    | 3. Initialize payment (POST /api/payroll/initialize-payment)
    |
    v
Backend creates Razorpay order
    |
    | 4. Returns order details
    v
Mobile App
    |
    | 5. Show Razorpay payment UI
    |
    v
User completes payment
    |
    | 6. Razorpay returns payment details
    |
    v
Mobile App
    |
    | 7. Verify payment (POST /api/payroll/verify-payment)
    |
    v
Backend
    |
    | 8. Verifies signature
    | 9. Generates PDFs
    | 10. Sends WhatsApp messages
    |
    v
Done! Workers receive salary slips on WhatsApp
```

## Notes

- All amounts are in INR (Indian Rupees)
- Phone numbers must include country code (+91 for India)
- Salary slips are automatically generated and sent
- PDFs are stored in `uploads/salary-slips/` directory
- All timestamps are in ISO 8601 format
