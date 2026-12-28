import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import app from '../src/app.js';
import { prisma } from '../src/config/db.js';
import { verifyCheckoutSignature, verifyWebhookSignature } from '../src/config/razorpay.js';
import * as paymentService from '../src/services/payment.service.js';

const TEST_KEY_SECRET = 'test_rzp_key_secret_phase11';
const TEST_WEBHOOK_SECRET = 'test_rzp_wh_secret_phase11';

function signCheckout(orderId, paymentId, secret = TEST_KEY_SECRET) {
  return crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
}

function signWebhook(rawBody, secret = TEST_WEBHOOK_SECRET) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

describe('Phase 11 Payment Gateway (Razorpay) Tests', () => {
  let server;
  let baseUrl;
  let userA;
  let userB;
  let tokenA;
  let tokenB;
  let orderA;
  let createdPayment;
  const suffix = Date.now();
  const mockRzOrderId = `order_test_${suffix}`;
  const mockRzPaymentId = `pay_test_${suffix}`;
  const mockRzRefundId = `rfnd_test_${suffix}`;

  const stubRazorpay = {
    orders: {
      create: async (params) => ({
        id: mockRzOrderId,
        amount: params.amount,
        currency: params.currency,
        receipt: params.receipt,
        status: 'created',
      }),
    },
    payments: {
      fetch: async (id) => ({
        id,
        order_id: mockRzOrderId,
        amount: Math.round(Number(orderA.totalAmount) * 100),
        currency: 'INR',
        status: 'captured',
        method: 'upi',
        captured: true,
      }),
      refund: async (_id, params) => ({
        id: mockRzRefundId,
        amount: params.amount,
        currency: 'INR',
        status: 'processed',
      }),
    },
  };

  async function api(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json };
  }

  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    // Register two customers via real auth API
    const regA = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Pay Test A',
        email: `pay_a_${suffix}@example.com`,
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    tokenA = regA.json.data.accessToken;
    userA = regA.json.data.user;

    const regB = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Pay Test B',
        email: `pay_b_${suffix}@example.com`,
        password: 'Password@123',
        confirmPassword: 'Password@123',
      }),
    });
    tokenB = regB.json.data.accessToken;
    userB = regB.json.data.user;

    // Create a real DB order for userA to test payment lifecycle without duplicating checkout setup
    orderA = await prisma.order.create({
      data: {
        orderNumber: `ORD-2026-P11${String(suffix).slice(-5)}`,
        userId: userA.id,
        shippingMethod: 'STANDARD',
        shippingAddress: {
          fullName: 'Pay Test A',
          phone: '9876543210',
          addressLine1: '1 Test Street',
          city: 'Chennai',
          state: 'TN',
          postalCode: '600001',
          country: 'India',
        },
        subtotal: 1000.0,
        discountAmount: 0.0,
        taxAmount: 0.0,
        shippingFee: 0.0,
        totalAmount: 1000.0,
        currency: 'INR',
        status: 'PENDING',
        paymentStatus: 'PENDING',
      },
    });
  });

  after(async () => {
    try {
      await prisma.paymentEvent.deleteMany({
        where: { gatewayOrderId: mockRzOrderId },
      });
      await prisma.refund.deleteMany({
        where: { orderId: orderA?.id },
      });
      await prisma.payment.deleteMany({
        where: { orderId: orderA?.id },
      });
      if (orderA?.id) {
        await prisma.order.delete({ where: { id: orderA.id } });
      }
      if (userA?.id || userB?.id) {
        await prisma.user.deleteMany({
          where: { id: { in: [userA?.id, userB?.id].filter(Boolean) } },
        });
      }
    } finally {
      server?.close();
    }
  });

  it('1. HMAC signature helpers accept valid signatures and reject tampered ones', () => {
    const validCheckout = signCheckout(mockRzOrderId, mockRzPaymentId);
    assert.equal(
      verifyCheckoutSignature({
        razorpayOrderId: mockRzOrderId,
        razorpayPaymentId: mockRzPaymentId,
        razorpaySignature: validCheckout,
        secret: TEST_KEY_SECRET,
      }),
      true
    );
    assert.equal(
      verifyCheckoutSignature({
        razorpayOrderId: mockRzOrderId,
        razorpayPaymentId: mockRzPaymentId,
        razorpaySignature: 'tampered_sig',
        secret: TEST_KEY_SECRET,
      }),
      false
    );

    const raw = Buffer.from(JSON.stringify({ event: 'payment.captured' }), 'utf8');
    const validWh = signWebhook(raw);
    assert.equal(verifyWebhookSignature(raw, validWh, TEST_WEBHOOK_SECRET), true);
    assert.equal(verifyWebhookSignature(raw, 'bad_wh_sig', TEST_WEBHOOK_SECRET), false);
  });

  it('2. Enforces authentication (401), RBAC (403), and order ownership isolation (404)', async () => {
    const unauth = await api('/api/payments');
    assert.equal(unauth.status, 401);

    const adminForbidden = await api('/api/admin/payments', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(adminForbidden.status, 403);

    const otherOrderSummary = await api(`/api/orders/${orderA.id}/payment`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(otherOrderSummary.status, 404);

    await assert.rejects(
      () => paymentService.createPaymentOrder(userB.id, orderA.id, null, stubRazorpay),
      (err) => err.statusCode === 404
    );
  });

  it('3. Creates payment order with authoritative DB amount and reuses active attempt', async () => {
    const first = await paymentService.createPaymentOrder(
      userA.id,
      orderA.id,
      `idem_${suffix}`,
      stubRazorpay
    );
    assert.equal(first.reused, false);
    assert.equal(first.razorpayOrderId, mockRzOrderId);
    assert.equal(first.amountPaise, 100000);
    assert.equal(first.currency, 'INR');
    createdPayment = first;

    const second = await paymentService.createPaymentOrder(
      userA.id,
      orderA.id,
      null,
      stubRazorpay
    );
    assert.equal(second.reused, true);
    assert.equal(second.paymentId, first.paymentId);
  });

  it('4. Rejects invalid signature, verifies valid signature, and handles duplicate callback idempotently', async () => {
    await assert.rejects(
      () =>
        paymentService.verifyPayment(
          userA.id,
          {
            razorpay_order_id: mockRzOrderId,
            razorpay_payment_id: mockRzPaymentId,
            razorpay_signature: 'invalid_signature',
          },
          { secret: TEST_KEY_SECRET, razorpayClient: stubRazorpay }
        ),
      (err) => err.statusCode === 400
    );

    const validSig = signCheckout(mockRzOrderId, mockRzPaymentId);
    const verified = await paymentService.verifyPayment(
      userA.id,
      {
        razorpay_order_id: mockRzOrderId,
        razorpay_payment_id: mockRzPaymentId,
        razorpay_signature: validSig,
      },
      { secret: TEST_KEY_SECRET, razorpayClient: stubRazorpay }
    );
    assert.equal(verified.alreadyVerified, false);
    assert.equal(verified.payment.status, 'CAPTURED');

    const replay = await paymentService.verifyPayment(
      userA.id,
      {
        razorpay_order_id: mockRzOrderId,
        razorpay_payment_id: mockRzPaymentId,
        razorpay_signature: validSig,
      },
      { secret: TEST_KEY_SECRET, razorpayClient: stubRazorpay }
    );
    assert.equal(replay.alreadyVerified, true);
    assert.equal(replay.payment.status, 'CAPTURED');

    const refreshedOrder = await prisma.order.findUnique({ where: { id: orderA.id } });
    assert.equal(refreshedOrder.paymentStatus, 'CAPTURED');
  });

  it('5. Handles webhook signature check, idempotent duplicate events, and out-of-order protection', async () => {
    const failedPayload = Buffer.from(
      JSON.stringify({
        event: 'payment.failed',
        payload: {
          payment: {
            entity: {
              id: mockRzPaymentId,
              order_id: mockRzOrderId,
              method: 'upi',
              error_description: 'Late failed event',
            },
          },
        },
      }),
      'utf8'
    );

    // Invalid webhook signature rejected
    await assert.rejects(
      () =>
        paymentService.handleWebhook(failedPayload, 'wrong_sig', `evt_bad_${suffix}`, {
          webhookSecret: TEST_WEBHOOK_SECRET,
        }),
      (err) => err.statusCode === 400
    );

    // Out-of-order payment.failed MUST NOT downgrade CAPTURED payment
    const validSig = signWebhook(failedPayload);
    const firstWh = await paymentService.handleWebhook(
      failedPayload,
      validSig,
      `evt_late_fail_${suffix}`,
      { webhookSecret: TEST_WEBHOOK_SECRET }
    );
    assert.equal(firstWh.duplicate, false);
    assert.equal(firstWh.status, 'IGNORED');

    const dupWh = await paymentService.handleWebhook(
      failedPayload,
      validSig,
      `evt_late_fail_${suffix}`,
      { webhookSecret: TEST_WEBHOOK_SECRET }
    );
    assert.equal(dupWh.duplicate, true);

    const paymentAfter = await prisma.payment.findUnique({ where: { id: createdPayment.paymentId } });
    assert.equal(paymentAfter.status, 'CAPTURED');
  });

  it('6. Validates refund bounds and processes partial refund cleanly', async () => {
    // Reject refund exceeding captured amount
    await assert.rejects(
      () =>
        paymentService.initiateRefund(
          userA.id,
          createdPayment.paymentId,
          { amount: 1500, reason: 'Too high' },
          stubRazorpay
        ),
      (err) => err.statusCode === 400
    );

    // Process valid partial refund
    const res = await paymentService.initiateRefund(
      userA.id,
      createdPayment.paymentId,
      { amount: 400, reason: 'Partial test refund' },
      stubRazorpay
    );
    assert.equal(res.payment.status, 'PARTIALLY_REFUNDED');
    assert.equal(res.payment.refundedAmount, 400);

    const customerList = await api('/api/payments', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(customerList.status, 200);
    assert.ok(customerList.json.data.some((p) => p.id === createdPayment.paymentId));
  });
});
