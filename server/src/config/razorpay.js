import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from './env.js';

let razorpayInstance = null;

/**
 * Checks whether Razorpay API credentials appear configured (non-placeholder).
 */
export function isRazorpayConfigured() {
  const { keyId, keySecret } = env.razorpay;
  if (!keyId || !keySecret) return false;
  if (keyId.includes('your_key_id') || keySecret.includes('your_razorpay_key_secret')) {
    return false;
  }
  return true;
}

export function isWebhookSecretConfigured() {
  const { webhookSecret } = env.razorpay;
  if (!webhookSecret) return false;
  if (webhookSecret.includes('your_razorpay_webhook_secret')) return false;
  return true;
}

/**
 * Returns a lazy singleton Razorpay SDK client.
 */
export function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    const err = new Error(
      'Razorpay payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }

  return razorpayInstance;
}

/**
 * Constant-time HMAC-SHA256 verification helper.
 */
function timingSafeEqualHex(expectedHex, receivedHex) {
  if (typeof expectedHex !== 'string' || typeof receivedHex !== 'string') {
    return false;
  }
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(receivedHex, 'utf8');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Verifies Razorpay Checkout signature: HMAC_SHA256(orderId|paymentId, keySecret).
 */
export function verifyCheckoutSignature({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  secret = env.razorpay.keySecret,
}) {
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const body = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return timingSafeEqualHex(expected, razorpaySignature);
}

/**
 * Verifies Razorpay Webhook signature using exact raw request body Buffer.
 */
export function verifyWebhookSignature(rawBody, signature, secret = env.razorpay.webhookSecret) {
  if (!secret || !signature || !rawBody) {
    return false;
  }
  const bodyBuffer = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const expected = crypto.createHmac('sha256', secret).update(bodyBuffer).digest('hex');
  return timingSafeEqualHex(expected, signature);
}
