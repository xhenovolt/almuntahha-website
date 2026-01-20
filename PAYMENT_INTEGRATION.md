# Munopay Payment Integration Guide

## Overview

The Al-Muntahha website now includes full Munopay payment gateway integration for handling donations and course purchases. This guide explains the integration and how to use it.

## Configuration

### Environment Variables

Add the following to your `.env.local` file:

```env
MUNOPAY_API_KEY=Mp_key-091143e30ba5c8d5c3bcfe924c1ebbb0-X
MUNOPAY_WEBHOOK_SECRET=2900e03a57bfbeecfa7195f1
MUNOPAY_API_URL=https://payments.munopay.com/api/v1/deposit
```

These credentials are already configured in the project.

## API Endpoints

### 1. Create Payment Request

**Endpoint:** `POST /api/payments`

**Purpose:** Create a payment request for donations or course purchases

**Request Body:**
```json
{
  "type": "donation",
  "amount": 5000,
  "currency": "USD",
  "description": "Support Al-Muntahha",
  "userEmail": "donor@example.com",
  "returnUrl": "https://almuntahha.org/donate"
}
```

**For Course Purchase:**
```json
{
  "type": "course",
  "amount": 9900,
  "currency": "USD",
  "description": "Quranic Studies Course",
  "courseId": 1,
  "userEmail": "student@example.com",
  "returnUrl": "https://almuntahha.org/courses/quranic-studies"
}
```

**Response:**
```json
{
  "success": true,
  "paymentId": "pay_123456",
  "redirectUrl": "https://payments.munopay.com/checkout/...",
  "amount": 5000,
  "currency": "USD",
  "type": "donation"
}
```

### 2. Check Payment Status

**Endpoint:** `GET /api/payments?paymentId=pay_123456`

**Purpose:** Check the status of a payment

**Response:**
```json
{
  "success": true,
  "paymentId": "pay_123456",
  "status": "completed",
  "amount": 5000,
  "currency": "USD",
  "createdAt": "2024-01-20T10:30:00Z"
}
```

### 3. Webhook Handler

**Endpoint:** `POST /api/webhooks/munopay`

**Purpose:** Receive payment confirmation callbacks from Munopay

- Verifies webhook signature for security
- Records completed donations/enrollments in database
- Logs failed payment attempts
- Handles pending payment states

## Frontend Integration

### Creating a Donation

```javascript
async function createDonation(amount) {
  const response = await fetch('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'donation',
      amount: amount * 100, // Convert to cents
      currency: 'USD',
      description: 'Support Al-Muntahha Islamic Organization',
      userEmail: userEmail,
    }),
  });

  const data = await response.json();
  
  if (data.success) {
    // Redirect to Munopay checkout
    window.location.href = data.redirectUrl;
  }
}
```

### Enrolling in a Course

```javascript
async function purchaseCourse(courseId, courseName, price) {
  const response = await fetch('/api/payments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'course',
      amount: Math.round(price * 100), // Convert to cents
      currency: 'USD',
      description: `Course: ${courseName}`,
      courseId: courseId,
      userEmail: userEmail,
    }),
  });

  const data = await response.json();
  
  if (data.success) {
    // Redirect to Munopay checkout
    window.location.href = data.redirectUrl;
  }
}
```

## Database Schema Requirements

The integration expects the following tables (optional but recommended):

### Donations Table
```sql
CREATE TABLE donations (
  id SERIAL PRIMARY KEY,
  amount DECIMAL(10, 2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  donor_email VARCHAR(255),
  payment_id VARCHAR(255) UNIQUE,
  status VARCHAR(50) DEFAULT 'pending',
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Course Enrollments Table
```sql
CREATE TABLE course_enrollments (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  payment_id VARCHAR(255) UNIQUE,
  status VARCHAR(50) DEFAULT 'pending',
  enrolled_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Payment Flow

1. **User Initiates Payment**
   - User clicks "Donate" or "Enroll" button
   - Frontend calls `POST /api/payments` with payment details

2. **Backend Creates Payment Request**
   - Validates input
   - Calls Munopay API to create payment
   - Returns checkout URL to frontend

3. **User Completes Payment**
   - User redirected to Munopay payment page
   - User completes payment on Munopay
   - Munopay redirects back to `returnUrl`

4. **Webhook Confirmation**
   - Munopay sends webhook to `/api/webhooks/munopay`
   - Backend verifies webhook signature
   - Backend records donation or course enrollment
   - Backend logs payment status

## Error Handling

All endpoints include comprehensive error handling:

- **Validation Errors:** 400 Bad Request
- **Payment Gateway Errors:** 402/403 with details
- **Server Errors:** 500 with error message
- **Webhook Signature Verification:** 401 Unauthorized

## Security Considerations

1. **Webhook Signature Verification**
   - All webhooks are verified using HMAC-SHA256
   - Only valid webhooks are processed

2. **Parameterized Queries**
   - All database queries use parameterized statements
   - Protection against SQL injection

3. **Environment Variables**
   - API keys stored in `.env.local`
   - Never hardcoded in source code

4. **HTTPS Only**
   - All Munopay API calls use HTTPS
   - Webhook URLs should use HTTPS in production

## Testing

### Test Donation Flow

```bash
# Create a test donation
curl -X POST http://localhost:3000/api/payments \
  -H "Content-Type: application/json" \
  -d '{
    "type": "donation",
    "amount": 5000,
    "currency": "USD",
    "userEmail": "test@example.com"
  }'
```

### Check Payment Status

```bash
curl http://localhost:3000/api/payments?paymentId=pay_test_123
```

## Troubleshooting

### Database Timeout Issues

If you encounter `ETIMEDOUT` errors:

1. Check your database connection string in `.env.local`
2. Verify your database is accessible
3. The app now includes fallback mock data for development

### Webhook Not Received

1. Ensure webhook URL is publicly accessible
2. Check Munopay webhook configuration
3. Verify webhook secret in `.env.local`
4. Check server logs for webhook attempts

### Payment Not Recorded

1. Verify webhook signature (check server logs)
2. Check database tables exist
3. Verify database permissions
4. Review application logs for errors

## Support

For issues or questions:
- Check the API route files in `src/app/api/payments/`
- Review webhook handler in `src/app/api/webhooks/munopay/`
- Check environment configuration in `.env.local`

## References

- [Munopay Documentation](https://munopay.com/docs)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
