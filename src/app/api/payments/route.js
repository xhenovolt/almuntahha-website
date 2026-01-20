/**
 * Payment Processing API Route
 * Handles payment requests for donations and course purchases via Munopay
 */

const MUNOPAY_API_URL = process.env.MUNOPAY_API_URL;
const MUNOPAY_API_KEY = process.env.MUNOPAY_API_KEY;

/**
 * POST /api/payments
 * Create a payment request for donation or course purchase
 * 
 * Request body:
 * {
 *   "type": "donation" | "course",
 *   "amount": number (in cents),
 *   "currency": "USD" (default),
 *   "description": "string",
 *   "courseId": number (for course purchases),
 *   "userEmail": "string",
 *   "returnUrl": "string" (callback URL after payment)
 * }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      type,
      amount,
      currency = 'USD',
      description,
      courseId,
      userEmail,
      returnUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/donate`,
    } = body;

    // Validation
    if (!type || !['donation', 'course'].includes(type)) {
      return Response.json(
        { error: 'Invalid payment type. Must be "donation" or "course".' },
        { status: 400 }
      );
    }

    if (!amount || amount <= 0) {
      return Response.json(
        { error: 'Invalid amount. Must be greater than 0.' },
        { status: 400 }
      );
    }

    if (!userEmail) {
      return Response.json(
        { error: 'User email is required.' },
        { status: 400 }
      );
    }

    // Build payment request payload
    const paymentPayload = {
      amount,
      currency,
      description: description || `${type === 'donation' ? 'Donation to Al-Muntahha' : 'Course Purchase'}`,
      metadata: {
        type,
        courseId: courseId || null,
        userEmail,
        timestamp: new Date().toISOString(),
      },
      returnUrl,
      // Webhook URL for payment confirmation
      webhookUrl: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/webhooks/munopay`,
    };

    // Call Munopay API
    const response = await fetch(MUNOPAY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MUNOPAY_API_KEY}`,
      },
      body: JSON.stringify(paymentPayload),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Munopay API error:', errorData);
      return Response.json(
        {
          error: 'Payment gateway error',
          details: errorData.message || 'Unable to process payment request',
        },
        { status: response.status }
      );
    }

    const paymentData = await response.json();

    // Return payment details including redirect URL
    return Response.json({
      success: true,
      paymentId: paymentData.id,
      redirectUrl: paymentData.payment_url || paymentData.checkout_url,
      amount,
      currency,
      type,
    });
  } catch (error) {
    console.error('Payment processing error:', error);
    return Response.json(
      {
        error: 'Internal server error',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/payments/:paymentId
 * Retrieve payment status
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const paymentId = searchParams.get('paymentId');

    if (!paymentId) {
      return Response.json(
        { error: 'Payment ID is required.' },
        { status: 400 }
      );
    }

    // Check payment status with Munopay
    const response = await fetch(`${MUNOPAY_API_URL}/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MUNOPAY_API_KEY}`,
      },
    });

    if (!response.ok) {
      return Response.json(
        { error: 'Payment not found or expired.' },
        { status: 404 }
      );
    }

    const paymentData = await response.json();

    return Response.json({
      success: true,
      paymentId,
      status: paymentData.status,
      amount: paymentData.amount,
      currency: paymentData.currency,
      createdAt: paymentData.created_at,
    });
  } catch (error) {
    console.error('Payment status check error:', error);
    return Response.json(
      {
        error: 'Internal server error',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
