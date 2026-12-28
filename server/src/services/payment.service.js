import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import {
  getRazorpayClient,
  isRazorpayConfigured,
  isWebhookSecretConfigured,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from '../config/razorpay.js';
import {
  canAdvancePaymentStatus,
  fromPaise,
  isOrderPayable,
  PAID_PAYMENT_STATUSES,
  REUSABLE_PAYMENT_STATUSES,
  toPaise,
} from '../constants/paymentStatus.js';
import { ApiError } from '../utils/ApiError.js';

const TX_OPTIONS = { maxWait: 10000, timeout: 25000 };

function serializePayment(payment) {
  if (!payment) return null;
  return {
    id: payment.id,
    orderId: payment.orderId,
    orderNumber: payment.order?.orderNumber || undefined,
    userId: payment.userId,
    provider: payment.gateway,
    gatewayOrderId: payment.gatewayOrderId,
    gatewayPaymentId: payment.gatewayPaymentId,
    amount: Number(payment.amount),
    refundedAmount: Number(payment.refundedAmount || 0),
    currency: payment.currency,
    method: payment.method,
    status: payment.status,
    failureReason: payment.failureReason,
    verifiedAt: payment.verifiedAt,
    capturedAt: payment.capturedAt,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    order: payment.order
      ? {
          id: payment.order.id,
          orderNumber: payment.order.orderNumber,
          totalAmount: Number(payment.order.totalAmount),
          currency: payment.order.currency,
          status: payment.order.status,
          paymentStatus: payment.order.paymentStatus,
          user: payment.order.user
            ? {
                id: payment.order.user.id,
                name: payment.order.user.name,
                email: payment.order.user.email,
              }
            : undefined,
        }
      : undefined,
    refunds: payment.refunds
      ? payment.refunds.map((r) => ({
          id: r.id,
          gatewayRefundId: r.gatewayRefundId,
          amount: Number(r.amount),
          currency: r.currency,
          status: r.status,
          reason: r.reason,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        }))
      : undefined,
    events: payment.events
      ? payment.events.map((e) => ({
          id: e.id,
          eventId: e.eventId,
          eventType: e.eventType,
          status: e.status,
          processedAt: e.processedAt,
          errorMessage: e.errorMessage,
        }))
      : undefined,
  };
}

/**
 * Creates or reuses a Razorpay order for an existing unpaid E-Commerce order.
 * Authoritative amount is always read from PostgreSQL order.totalAmount.
 */
export async function createPaymentOrder(userId, orderId, idempotencyKey = null, razorpayClientOverride = null) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      payments: { orderBy: { createdAt: 'desc' } },
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.userId !== userId) {
    throw new ApiError(404, 'Order not found');
  }

  if (PAID_PAYMENT_STATUSES.includes(order.paymentStatus)) {
    throw new ApiError(409, 'This order has already been paid');
  }

  if (!isOrderPayable(order)) {
    throw new ApiError(400, `Order with status ${order.status} is not eligible for payment`);
  }

  if (idempotencyKey) {
    const existingByKey = await prisma.payment.findUnique({
      where: { idempotencyKey },
      include: { order: { select: { id: true, orderNumber: true, totalAmount: true, currency: true, status: true, paymentStatus: true } } },
    });
    if (existingByKey) {
      if (existingByKey.orderId !== order.id || existingByKey.userId !== userId) {
        throw new ApiError(409, 'Idempotency key already used for another payment');
      }
      return {
        keyId: env.razorpay.keyId,
        paymentId: existingByKey.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        razorpayOrderId: existingByKey.gatewayOrderId,
        amount: Number(existingByKey.amount),
        amountPaise: toPaise(existingByKey.amount),
        currency: existingByKey.currency,
        status: existingByKey.status,
        reused: true,
      };
    }
  }

  // Reuse an active unpaid attempt for the same order to prevent duplicate initiations
  const activeAttempt = order.payments.find(
    (p) =>
      REUSABLE_PAYMENT_STATUSES.includes(p.status) &&
      toPaise(p.amount) === toPaise(order.totalAmount) &&
      p.currency === (order.currency || 'INR')
  );

  if (activeAttempt) {
    return {
      keyId: env.razorpay.keyId,
      paymentId: activeAttempt.id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: activeAttempt.gatewayOrderId,
      amount: Number(activeAttempt.amount),
      amountPaise: toPaise(activeAttempt.amount),
      currency: activeAttempt.currency,
      status: activeAttempt.status,
      reused: true,
    };
  }

  const amountPaise = toPaise(order.totalAmount);
  if (amountPaise <= 0) {
    throw new ApiError(400, 'Order payable amount must be greater than zero');
  }

  const currency = (order.currency || 'INR').toUpperCase();
  const razorpay = razorpayClientOverride || getRazorpayClient();

  let rzOrder;
  try {
    rzOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency,
      receipt: order.orderNumber,
      notes: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId,
      },
    });
  } catch (err) {
    const message = err?.error?.description || err?.message || 'Unable to initiate Razorpay payment order';
    throw new ApiError(502, `Payment gateway error: ${message}`);
  }

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      userId,
      gateway: 'RAZORPAY',
      gatewayOrderId: rzOrder.id,
      amount: order.totalAmount,
      currency,
      status: 'CREATED',
      idempotencyKey: idempotencyKey || null,
      rawResponse: {
        id: rzOrder.id,
        amount: rzOrder.amount,
        currency: rzOrder.currency,
        receipt: rzOrder.receipt,
        status: rzOrder.status,
      },
    },
  });

  return {
    keyId: env.razorpay.keyId,
    paymentId: payment.id,
    orderId: order.id,
    orderNumber: order.orderNumber,
    razorpayOrderId: payment.gatewayOrderId,
    amount: Number(payment.amount),
    amountPaise,
    currency: payment.currency,
    status: payment.status,
    reused: false,
  };
}

/**
 * Verifies a Razorpay checkout callback signature on the backend and marks payment/order paid atomically.
 */
export async function verifyPayment(
  userId,
  { razorpay_order_id, razorpay_payment_id, razorpay_signature },
  options = {}
) {
  const payment = await prisma.payment.findUnique({
    where: { gatewayOrderId: razorpay_order_id },
    include: { order: true },
  });

  if (!payment || !payment.order) {
    throw new ApiError(404, 'Payment record not found');
  }

  if (payment.order.userId !== userId) {
    throw new ApiError(404, 'Payment record not found');
  }

  // Idempotent replay when already captured for the same payment id
  if (payment.status === 'CAPTURED') {
    if (payment.gatewayPaymentId && payment.gatewayPaymentId !== razorpay_payment_id) {
      throw new ApiError(409, 'Order is already paid with a different payment reference');
    }
    return { payment: serializePayment(payment), alreadyVerified: true };
  }

  // Prevent linking an already-used gatewayPaymentId to another payment/order
  const duplicatePaymentId = await prisma.payment.findUnique({
    where: { gatewayPaymentId: razorpay_payment_id },
  });
  if (duplicatePaymentId && duplicatePaymentId.id !== payment.id) {
    throw new ApiError(409, 'This payment reference is already linked to another order');
  }

  const secret = options.secret || env.razorpay.keySecret;
  if (!secret || (!options.secret && !isRazorpayConfigured())) {
    throw new ApiError(503, 'Razorpay verification secret is not configured');
  }

  const valid = verifyCheckoutSignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    secret,
  });

  if (!valid) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: canAdvancePaymentStatus(payment.status, 'FAILED') ? 'FAILED' : payment.status,
        failureReason: 'Invalid Razorpay signature verification',
      },
    });
    throw new ApiError(400, 'Payment signature verification failed');
  }

  // Optionally double-check payment details directly with Razorpay API when configured
  let fetchedPayment = null;
  const rzClient = options.razorpayClient || (isRazorpayConfigured() ? getRazorpayClient() : null);
  if (rzClient && !options.skipRemoteFetch) {
    try {
      fetchedPayment = await rzClient.payments.fetch(razorpay_payment_id);
      if (fetchedPayment.order_id !== razorpay_order_id) {
        throw new ApiError(400, 'Razorpay payment does not match order');
      }
      if (Number(fetchedPayment.amount) !== toPaise(payment.amount)) {
        throw new ApiError(400, 'Payment amount mismatch detected');
      }
      if ((fetchedPayment.currency || '').toUpperCase() !== payment.currency.toUpperCase()) {
        throw new ApiError(400, 'Payment currency mismatch detected');
      }
      if (fetchedPayment.status === 'failed') {
        throw new ApiError(400, 'Razorpay reports this payment as failed');
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
      throw new ApiError(502, 'Unable to verify payment status with Razorpay');
    }
  }

  const nextStatus = fetchedPayment?.status === 'authorized' ? 'AUTHORIZED' : 'CAPTURED';
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        gatewayPaymentId: razorpay_payment_id,
        gatewaySignature: razorpay_signature,
        method: fetchedPayment?.method || payment.method || 'razorpay',
        status: nextStatus,
        failureReason: null,
        verifiedAt: now,
        capturedAt: nextStatus === 'CAPTURED' ? now : payment.capturedAt,
        rawResponse: fetchedPayment
          ? {
              id: fetchedPayment.id,
              order_id: fetchedPayment.order_id,
              amount: fetchedPayment.amount,
              currency: fetchedPayment.currency,
              status: fetchedPayment.status,
              method: fetchedPayment.method,
              captured: fetchedPayment.captured,
            }
          : payment.rawResponse,
      },
      include: { order: true },
    });

    if (nextStatus === 'CAPTURED') {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: 'CAPTURED' },
      });
    } else if (payment.order.paymentStatus === 'PENDING') {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: 'AUTHORIZED' },
      });
    }

    await tx.paymentEvent.upsert({
      where: { eventId: `verify:${razorpay_payment_id}:${nextStatus}` },
      update: {},
      create: {
        provider: 'RAZORPAY',
        eventId: `verify:${razorpay_payment_id}:${nextStatus}`,
        eventType: `client.verify.${nextStatus.toLowerCase()}`,
        paymentId: payment.id,
        gatewayOrderId: razorpay_order_id,
        gatewayPaymentId: razorpay_payment_id,
        status: 'PROCESSED',
        payload: {
          orderId: payment.orderId,
          razorpay_order_id,
          razorpay_payment_id,
          status: nextStatus,
        },
      },
    });

    return updatedPayment;
  }, TX_OPTIONS);

  return { payment: serializePayment(updated), alreadyVerified: false };
}

/**
 * Records a payment failure or customer modal dismissal without marking paid orders failed.
 */
export async function recordPaymentFailure(
  userId,
  { razorpay_order_id, razorpay_payment_id, reason, status = 'FAILED' }
) {
  const payment = await prisma.payment.findUnique({
    where: { gatewayOrderId: razorpay_order_id },
    include: { order: true },
  });

  if (!payment || !payment.order || payment.order.userId !== userId) {
    throw new ApiError(404, 'Payment record not found');
  }

  if (PAID_PAYMENT_STATUSES.includes(payment.status)) {
    return serializePayment(payment);
  }

  const nextStatus = status === 'CANCELLED' ? 'CANCELLED' : 'FAILED';
  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.payment.update({
      where: { id: payment.id },
      data: {
        gatewayPaymentId: razorpay_payment_id || payment.gatewayPaymentId,
        status: nextStatus,
        failureReason: reason || (nextStatus === 'CANCELLED' ? 'Payment cancelled by customer' : 'Payment failed'),
      },
      include: { order: true },
    });

    if (payment.order.paymentStatus === 'PENDING') {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: nextStatus === 'CANCELLED' ? 'PENDING' : 'FAILED' },
      });
    }
    return p;
  }, TX_OPTIONS);

  return serializePayment(updated);
}

/**
 * Verifies and processes Razorpay webhooks idempotently using the exact raw request body.
 */
export async function handleWebhook(rawBody, signature, eventIdHeader, options = {}) {
  const secret = options.webhookSecret || env.razorpay.webhookSecret;
  if (!secret || (!options.webhookSecret && !isWebhookSecretConfigured())) {
    throw new ApiError(503, 'Razorpay webhook secret is not configured');
  }

  if (!signature || !verifyWebhookSignature(rawBody, signature, secret)) {
    throw new ApiError(400, 'Invalid webhook signature');
  }

  let body;
  try {
    const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'Invalid webhook JSON payload');
  }

  const eventType = body?.event;
  if (!eventType) {
    throw new ApiError(400, 'Missing webhook event type');
  }

  const paymentEntity = body?.payload?.payment?.entity || null;
  const orderEntity = body?.payload?.order?.entity || null;
  const refundEntity = body?.payload?.refund?.entity || null;

  const gatewayOrderId = paymentEntity?.order_id || orderEntity?.id || null;
  const gatewayPaymentId = paymentEntity?.id || refundEntity?.payment_id || null;

  const eventId =
    eventIdHeader ||
    body?.id ||
    `${eventType}:${refundEntity?.id || gatewayPaymentId || gatewayOrderId || 'unknown'}:${body?.created_at || Date.now()}`;

  // Idempotency check
  const existingEvent = await prisma.paymentEvent.findUnique({ where: { eventId } });
  if (existingEvent) {
    return { duplicate: true, eventId, eventType, status: existingEvent.status };
  }

  const payment = gatewayOrderId
    ? await prisma.payment.findUnique({ where: { gatewayOrderId }, include: { order: true } })
    : gatewayPaymentId
      ? await prisma.payment.findUnique({ where: { gatewayPaymentId }, include: { order: true } })
      : null;

  let eventStatus = 'PROCESSED';
  let errorMessage = null;

  await prisma.$transaction(async (tx) => {
    if (payment) {
      const now = new Date();
      if (eventType === 'payment.authorized') {
        if (canAdvancePaymentStatus(payment.status, 'AUTHORIZED')) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              gatewayPaymentId: gatewayPaymentId || payment.gatewayPaymentId,
              method: paymentEntity?.method || payment.method,
              status: 'AUTHORIZED',
              verifiedAt: payment.verifiedAt || now,
            },
          });
          if (payment.order.paymentStatus === 'PENDING') {
            await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'AUTHORIZED' } });
          }
        } else {
          eventStatus = 'IGNORED';
        }
      } else if (eventType === 'payment.captured' || eventType === 'order.paid') {
        if (canAdvancePaymentStatus(payment.status, 'CAPTURED')) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              gatewayPaymentId: gatewayPaymentId || payment.gatewayPaymentId,
              method: paymentEntity?.method || payment.method,
              status: 'CAPTURED',
              failureReason: null,
              verifiedAt: payment.verifiedAt || now,
              capturedAt: payment.capturedAt || now,
            },
          });
          await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'CAPTURED' } });
        } else {
          eventStatus = 'IGNORED';
        }
      } else if (eventType === 'payment.failed') {
        if (!PAID_PAYMENT_STATUSES.includes(payment.status)) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              gatewayPaymentId: gatewayPaymentId || payment.gatewayPaymentId,
              method: paymentEntity?.method || payment.method,
              status: 'FAILED',
              failureReason: paymentEntity?.error_description || 'Payment failed at gateway',
            },
          });
          if (!PAID_PAYMENT_STATUSES.includes(payment.order.paymentStatus)) {
            await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: 'FAILED' } });
          }
        } else {
          eventStatus = 'IGNORED';
        }
      } else if (
        eventType === 'refund.created' ||
        eventType === 'refund.processed' ||
        eventType === 'refund.failed'
      ) {
        if (refundEntity?.id) {
          const refundAmt = fromPaise(refundEntity.amount || 0);
          const refundStatus =
            eventType === 'refund.processed'
              ? 'PROCESSED'
              : eventType === 'refund.failed'
                ? 'FAILED'
                : 'PENDING';

          await tx.refund.upsert({
            where: { gatewayRefundId: refundEntity.id },
            update: { status: refundStatus },
            create: {
              paymentId: payment.id,
              orderId: payment.orderId,
              gatewayRefundId: refundEntity.id,
              amount: refundAmt,
              currency: (refundEntity.currency || payment.currency || 'INR').toUpperCase(),
              status: refundStatus,
              reason: refundEntity.notes?.reason || null,
            },
          });

          if (refundStatus === 'PROCESSED') {
            const agg = await tx.refund.aggregate({
              where: { paymentId: payment.id, status: 'PROCESSED' },
              _sum: { amount: true },
            });
            const totalRefunded = Number(agg._sum.amount || 0);
            const nextPayStatus =
              totalRefunded >= Number(payment.amount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
            await tx.payment.update({
              where: { id: payment.id },
              data: { refundedAmount: totalRefunded, status: nextPayStatus },
            });
            await tx.order.update({
              where: { id: payment.orderId },
              data: { paymentStatus: nextPayStatus },
            });
          } else if (refundStatus === 'PENDING' && payment.status === 'CAPTURED') {
            await tx.payment.update({
              where: { id: payment.id },
              data: { status: 'REFUND_PENDING' },
            });
          }
        } else {
          eventStatus = 'IGNORED';
        }
      } else {
        eventStatus = 'IGNORED';
      }
    } else {
      eventStatus = 'IGNORED';
      errorMessage = 'No matching local payment record found';
    }

    await tx.paymentEvent.create({
      data: {
        provider: 'RAZORPAY',
        eventId,
        eventType,
        paymentId: payment?.id || null,
        gatewayOrderId,
        gatewayPaymentId,
        status: eventStatus,
        errorMessage,
        payload: body,
      },
    });
  }, TX_OPTIONS);

  return { duplicate: false, eventId, eventType, status: eventStatus };
}

export async function listCustomerPayments(userId, query = {}) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where = {
    order: { userId },
    ...(query.status ? { status: query.status } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { id: true, orderNumber: true, totalAmount: true, currency: true, status: true, paymentStatus: true } },
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items: rows.map(serializePayment),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function getCustomerPaymentById(userId, paymentId) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      order: { select: { id: true, orderNumber: true, userId: true, totalAmount: true, currency: true, status: true, paymentStatus: true } },
      refunds: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!payment || payment.order?.userId !== userId) {
    throw new ApiError(404, 'Payment not found');
  }
  return serializePayment(payment);
}

export async function getOrderPaymentSummary(userId, orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      payments: {
        orderBy: { createdAt: 'desc' },
        include: { refunds: { orderBy: { createdAt: 'desc' } } },
      },
    },
  });

  if (!order || order.userId !== userId) {
    throw new ApiError(404, 'Order not found');
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    paymentStatus: order.paymentStatus,
    totalAmount: Number(order.totalAmount),
    currency: order.currency,
    canPay: isOrderPayable(order),
    latestPayment: order.payments[0] ? serializePayment(order.payments[0]) : null,
    payments: order.payments.map(serializePayment),
  };
}

export async function getAdminPaymentStats() {
  const [totalPayments, captured, pending, failed, refunded, capturedSum] = await Promise.all([
    prisma.payment.count(),
    prisma.payment.count({ where: { status: 'CAPTURED' } }),
    prisma.payment.count({ where: { status: { in: ['CREATED', 'PENDING', 'AUTHORIZED'] } } }),
    prisma.payment.count({ where: { status: { in: ['FAILED', 'CANCELLED'] } } }),
    prisma.payment.count({ where: { status: { in: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'] } } }),
    prisma.payment.aggregate({
      where: { status: { in: ['CAPTURED', 'REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED'] } },
      _sum: { amount: true },
    }),
  ]);

  return {
    totalPayments,
    successfulPayments: captured,
    pendingPayments: pending,
    failedPayments: failed,
    refundedPayments: refunded,
    totalCapturedAmount: Number(capturedSum._sum.amount || 0),
  };
}

export async function listAdminPayments(query = {}) {
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;

  const where = {};
  if (query.status) where.status = query.status;
  if (query.startDate || query.endDate) {
    where.createdAt = {};
    if (query.startDate) where.createdAt.gte = new Date(query.startDate);
    if (query.endDate) where.createdAt.lte = new Date(query.endDate);
  }
  if (query.search) {
    where.OR = [
      { gatewayPaymentId: { contains: query.search, mode: 'insensitive' } },
      { gatewayOrderId: { contains: query.search, mode: 'insensitive' } },
      { order: { orderNumber: { contains: query.search, mode: 'insensitive' } } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            totalAmount: true,
            currency: true,
            status: true,
            paymentStatus: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    items: rows.map(serializePayment),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
}

export async function getAdminPaymentById(paymentId) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          totalAmount: true,
          currency: true,
          status: true,
          paymentStatus: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
      refunds: { orderBy: { createdAt: 'desc' } },
      events: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }
  return serializePayment(payment);
}

/**
 * Initiates a full or partial Razorpay refund (admin only).
 */
export async function initiateRefund(adminId, paymentId, { amount, reason } = {}, razorpayClientOverride = null) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true, refunds: true },
  });

  if (!payment) {
    throw new ApiError(404, 'Payment not found');
  }

  if (!['CAPTURED', 'PARTIALLY_REFUNDED'].includes(payment.status)) {
    throw new ApiError(400, `Payment in status ${payment.status} cannot be refunded`);
  }

  if (!payment.gatewayPaymentId) {
    throw new ApiError(400, 'Payment has no captured Razorpay payment ID');
  }

  const capturedPaise = toPaise(payment.amount);
  const alreadyRefundedPaise = payment.refunds
    .filter((r) => r.status !== 'FAILED')
    .reduce((sum, r) => sum + toPaise(r.amount), 0);
  const remainingPaise = capturedPaise - alreadyRefundedPaise;

  if (remainingPaise <= 0) {
    throw new ApiError(400, 'Payment has already been fully refunded');
  }

  const requestedPaise = amount ? toPaise(amount) : remainingPaise;
  if (requestedPaise <= 0 || requestedPaise > remainingPaise) {
    throw new ApiError(
      400,
      `Refund amount exceeds refundable balance (${fromPaise(remainingPaise)} ${payment.currency})`
    );
  }

  const razorpay = razorpayClientOverride || getRazorpayClient();
  let rzRefund;
  try {
    rzRefund = await razorpay.payments.refund(payment.gatewayPaymentId, {
      amount: requestedPaise,
      notes: {
        orderId: payment.orderId,
        paymentId: payment.id,
        reason: reason || 'Admin initiated refund',
      },
    });
  } catch (err) {
    const message = err?.error?.description || err?.message || 'Razorpay refund failed';
    throw new ApiError(502, `Refund failed: ${message}`);
  }

  const refundAmount = fromPaise(requestedPaise);
  const totalRefunded = fromPaise(alreadyRefundedPaise + requestedPaise);
  const isProcessed = rzRefund.status === 'processed';
  const nextPaymentStatus = isProcessed
    ? totalRefunded >= Number(payment.amount)
      ? 'REFUNDED'
      : 'PARTIALLY_REFUNDED'
    : 'REFUND_PENDING';

  const result = await prisma.$transaction(async (tx) => {
    const refund = await tx.refund.create({
      data: {
        paymentId: payment.id,
        orderId: payment.orderId,
        gatewayRefundId: rzRefund.id,
        amount: refundAmount,
        currency: payment.currency,
        status: isProcessed ? 'PROCESSED' : 'PENDING',
        reason: reason || null,
        initiatedById: adminId,
        rawResponse: {
          id: rzRefund.id,
          amount: rzRefund.amount,
          status: rzRefund.status,
        },
      },
    });

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        refundedAmount: totalRefunded,
        status: nextPaymentStatus,
      },
      include: { order: true, refunds: { orderBy: { createdAt: 'desc' } } },
    });

    if (isProcessed) {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: nextPaymentStatus },
      });
    }

    return { refund, payment: serializePayment(updatedPayment) };
  }, TX_OPTIONS);

  return result;
}
