/**
 * Munopay Webhook Handler
 * Handles payment confirmation callbacks from Munopay
 */

import sql from '@/lib/db';
import crypto from 'crypto';

const MUNOPAY_WEBHOOK_SECRET = process.env.MUNOPAY_WEBHOOK_SECRET;

/**
 * Verify webhook signature for security
 * @param {string} payload - Raw request body
 * @param {string} signature - Signature from Munopay header
 * @returns {boolean} True if signature is valid
 */
function verifyWebhookSignature(payload, signature) {
  try {
    const hash = crypto
      .createHmac('sha256', MUNOPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');
    
    return hash === signature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

/**
 * POST /api/webhooks/munopay
 * Webhook endpoint for Munopay payment notifications
 */
export async function POST(request) {
  try {
    const payload = await request.text();
    const signature = request.headers.get('x-munopay-signature');

    // Verify webhook signature
    if (!verifyWebhookSignature(payload, signature)) {
      console.warn('Invalid webhook signature');
      return Response.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }

    const body = JSON.parse(payload);
    const {
      id,
      status,
      amount,
      currency,
      metadata,
      createdAt,
    } = body;

    console.log(`Processing payment webhook: ${id} - Status: ${status}`);

    // Handle different payment statuses
    if (status === 'completed' || status === 'succeeded') {
      await handlePaymentSuccess(id, amount, currency, metadata);
    } else if (status === 'failed' || status === 'cancelled') {
      await handlePaymentFailure(id, metadata);
    } else if (status === 'pending') {
      await handlePaymentPending(id, metadata);
    }

    // Return 200 to acknowledge receipt
    return Response.json({
      success: true,
      message: 'Webhook processed successfully',
      paymentId: id,
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return Response.json(
      {
        error: 'Webhook processing failed',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * Handle successful payment
 */
async function handlePaymentSuccess(paymentId, amount, currency, metadata) {
  try {
    const { type, courseId, userEmail } = metadata;

    if (type === 'donation') {
      // Record donation in database
      await sql`
        INSERT INTO donations (
          amount,
          currency,
          donor_email,
          payment_id,
          status,
          processed_at
        ) VALUES (
          ${amount},
          ${currency},
          ${userEmail},
          ${paymentId},
          'completed',
          NOW()
        )
      `;

      console.log(`Donation recorded: ${paymentId} for ${userEmail}`);
    } else if (type === 'course' && courseId) {
      // Record course enrollment
      await sql`
        INSERT INTO course_enrollments (
          course_id,
          user_email,
          payment_id,
          status,
          enrolled_at
        ) VALUES (
          ${courseId},
          ${userEmail},
          ${paymentId},
          'completed',
          NOW()
        )
      `;

      console.log(`Course enrollment recorded: ${paymentId} for ${userEmail}`);
    }
  } catch (error) {
    console.error('Error handling payment success:', error);
    throw error;
  }
}

/**
 * Handle failed payment
 */
async function handlePaymentFailure(paymentId, metadata) {
  try {
    const { type, userEmail } = metadata;

    console.log(`Payment failed: ${paymentId} for user ${userEmail}`);

    // Log failed payment attempt if table exists
    try {
      await sql`
        INSERT INTO payment_failures (
          payment_id,
          user_email,
          failed_at
        ) VALUES (
          ${paymentId},
          ${userEmail},
          NOW()
        )
      `;
    } catch (err) {
      // Table might not exist, continue anyway
      console.warn('Could not log payment failure to database:', err.message);
    }
  } catch (error) {
    console.error('Error handling payment failure:', error);
  }
}

/**
 * Handle pending payment
 */
async function handlePaymentPending(paymentId, metadata) {
  try {
    const { userEmail } = metadata;
    console.log(`Payment pending: ${paymentId} for user ${userEmail}`);
  } catch (error) {
    console.error('Error handling payment pending:', error);
  }
}

/**
 * GET - Health check for webhook
 */
export async function GET() {
  return Response.json({
    status: 'webhook_ready',
    message: 'Munopay webhook endpoint is active',
  });
}
