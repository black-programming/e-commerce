import crypto from 'node:crypto';
import { prisma } from '../config/db.js';
import {
  canTransitionStatus,
  CUSTOMER_CANCELLABLE_STATUSES,
  TRACKING_STAGES,
} from '../constants/orderStatus.js';
import { ApiError } from '../utils/ApiError.js';
import { getAddressById } from './address.service.js';
import { validateCouponForSubtotal } from './coupon.service.js';
import { calculateShippingFeePaise } from './shipping.service.js';

function toPaise(val) {
  return Math.round(Number(val || 0) * 100);
}

function fromPaise(paise) {
  return Number((paise / 100).toFixed(2));
}

function getConfiguredTaxRatePercent() {
  const configured = Number(process.env.CHECKOUT_TAX_RATE_PERCENT || 0);
  if (!Number.isFinite(configured) || configured < 0) return 0;
  return configured;
}

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ORD-${year}-${suffix}`;
}

const ORDER_INCLUDE = {
  items: { orderBy: { createdAt: 'asc' } },
  statusHistory: { orderBy: { createdAt: 'asc' } },
  user: { select: { id: true, name: true, email: true, phone: true } },
};

function formatOrder(order, { includeUser = false } = {}) {
  const formatted = {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    couponCode: order.couponCode,
    shippingMethod: order.shippingMethod,
    shippingAddress: order.shippingAddress,
    subtotal: Number(order.subtotal),
    discount: Number(order.discountAmount),
    shippingFee: Number(order.shippingFee),
    tax: Number(order.taxAmount),
    total: Number(order.totalAmount),
    notes: order.notes,
    cancellationReason: order.cancellationReason,
    returnReason: order.returnReason,
    returnRequestedAt: order.returnRequestedAt,
    inventoryDeducted: order.inventoryDeducted,
    inventoryRestored: order.inventoryRestored,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: (order.items || []).map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productTitle,
      productSku: item.productSku,
      productImage: item.productImage,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.lineTotal),
    })),
    statusHistory: (order.statusHistory || []).map((entry) => ({
      id: entry.id,
      status: entry.status,
      previousStatus: entry.previousStatus,
      note: entry.note,
      changedByRole: entry.changedByRole,
      createdAt: entry.createdAt,
    })),
  };

  if (includeUser && order.user) {
    formatted.customer = order.user;
  }

  return formatted;
}

export async function createOrder(userId, payload, headerIdempotencyKey) {
  const idempotencyKey = headerIdempotencyKey || payload.idempotencyKey || null;

  // Idempotency check: return existing order if same key already placed by this user
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: ORDER_INCLUDE,
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw new ApiError(409, 'Idempotency key conflict.');
      }
      return { order: formatOrder(existing), idempotentReplay: true };
    }
  }

  // Validate delivery address ownership
  const address = await getAddressById(userId, payload.addressId);
  const addressSnapshot = {
    fullName: address.fullName,
    phone: address.phone,
    alternatePhoneNumber: address.alternatePhoneNumber,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2,
    landmark: address.landmark,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
    addressType: address.addressType,
    label: address.label,
  };

  // Load cart outside transaction first for fast fail on empty cart
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          product: {
            include: {
              category: true,
              inventory: true,
              images: {
                orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your shopping cart is empty.');
  }

  // Validate product availability & calculate authoritative subtotal
  let subtotalPaise = 0;
  const itemSnapshots = [];

  for (const item of cart.items) {
    const product = item.product;
    const categoryActive =
      product.category && product.category.isActive && !product.category.deletedAt;

    if (!product.isActive || product.deletedAt || !categoryActive) {
      throw new ApiError(400, `"${product.title}" is no longer available.`);
    }

    const availableStock = product.inventory?.stockQuantity ?? 0;
    if (availableStock < item.quantity) {
      throw new ApiError(
        409,
        `Insufficient stock for "${product.title}" (available: ${availableStock}, requested: ${item.quantity}).`
      );
    }

    const unitPricePaise = toPaise(product.price);
    const lineTotalPaise = unitPricePaise * item.quantity;
    subtotalPaise += lineTotalPaise;

    itemSnapshots.push({
      productId: product.id,
      inventoryId: product.inventory.id,
      previousQuantity: availableStock,
      productTitle: product.title,
      productSku: product.sku,
      productImage: product.images?.[0]?.url || null,
      quantity: item.quantity,
      unitPricePaise,
      lineTotalPaise,
    });
  }

  // Revalidate coupon server-side
  let discountPaise = 0;
  let couponRecord = null;
  if (payload.couponCode && payload.couponCode.trim()) {
    const result = await validateCouponForSubtotal({
      code: payload.couponCode,
      subtotalPaise,
      userId,
    });
    discountPaise = result.discountPaise;
    couponRecord = result.coupon;
  }

  const afterDiscountPaise = Math.max(0, subtotalPaise - discountPaise);
  const { method: shipping, feePaise: shippingFeePaise } = calculateShippingFeePaise(
    payload.shippingMethod,
    afterDiscountPaise
  );

  const taxRate = getConfiguredTaxRatePercent();
  const taxPaise = taxRate > 0 ? Math.round((afterDiscountPaise * taxRate) / 100) : 0;
  const totalPaise = afterDiscountPaise + shippingFeePaise + taxPaise;

  const orderNumber = generateOrderNumber();

  // Execute atomic order creation, conditional inventory deduction, audit trail & cart clear
  const createdOrder = await prisma.$transaction(
    async (tx) => {
      // Conditional atomic stock deduction (prevents overselling under concurrent requests)
      for (const snap of itemSnapshots) {
        const deducted = await tx.inventory.updateMany({
          where: {
            productId: snap.productId,
            stockQuantity: { gte: snap.quantity },
          },
          data: {
            stockQuantity: { decrement: snap.quantity },
          },
        });

        if (deducted.count === 0) {
          throw new ApiError(
            409,
            `Insufficient stock for "${snap.productTitle}". Please refresh your cart.`
          );
        }
      }

      if (couponRecord) {
        await tx.coupon.update({
          where: { id: couponRecord.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          couponId: couponRecord?.id || null,
          couponCode: couponRecord?.code || null,
          shippingMethod: shipping.id,
          shippingAddress: addressSnapshot,
          subtotal: fromPaise(subtotalPaise),
          discountAmount: fromPaise(discountPaise),
          shippingFee: fromPaise(shippingFeePaise),
          taxAmount: fromPaise(taxPaise),
          totalAmount: fromPaise(totalPaise),
          currency: 'INR',
          status: 'PENDING',
          paymentStatus: 'PENDING',
          idempotencyKey,
          inventoryDeducted: true,
          inventoryRestored: false,
          notes: payload.notes || null,
          items: {
            create: itemSnapshots.map((s) => ({
              productId: s.productId,
              productTitle: s.productTitle,
              productSku: s.productSku,
              productImage: s.productImage,
              unitPrice: fromPaise(s.unitPricePaise),
              quantity: s.quantity,
              lineTotal: fromPaise(s.lineTotalPaise),
            })),
          },
          statusHistory: {
            create: {
              status: 'PENDING',
              previousStatus: null,
              note: 'Order placed successfully',
              changedById: userId,
              changedByRole: 'CUSTOMER',
            },
          },
        },
        include: ORDER_INCLUDE,
      });

      // Record inventory movement entries for traceability
      await tx.inventoryMovement.createMany({
        data: itemSnapshots.map((s) => ({
          inventoryId: s.inventoryId,
          productId: s.productId,
          changeAmount: -s.quantity,
          previousQuantity: s.previousQuantity,
          newQuantity: s.previousQuantity - s.quantity,
          type: 'ORDER_DEDUCTION',
          reason: `Order ${orderNumber}`,
          createdBy: userId,
        })),
      });

      // Clear cart after successful order creation
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return order;
    },
    { maxWait: 10000, timeout: 30000 }
  );

  return { order: formatOrder(createdOrder), idempotentReplay: false };
}

export async function listCustomerOrders(userId, { status, page = 1, limit = 10 }) {
  const where = {
    userId,
    ...(status ? { status } : {}),
  };

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: rows.map((r) => formatOrder(r)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCustomerOrderById(userId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: ORDER_INCLUDE,
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  return formatOrder(order);
}

export async function getOrderTracking(userId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { statusHistory: { orderBy: { createdAt: 'asc' } } },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const historyMap = new Map(order.statusHistory.map((h) => [h.status, h]));

  const timeline = TRACKING_STAGES.map((stage) => {
    const entry = historyMap.get(stage.status);
    return {
      status: stage.status,
      label: stage.label,
      completed: Boolean(entry),
      isCurrent: order.status === stage.status,
      timestamp: entry?.createdAt || null,
      note: entry?.note || null,
    };
  });

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    timeline,
    history: order.statusHistory.map((h) => ({
      status: h.status,
      previousStatus: h.previousStatus,
      note: h.note,
      changedByRole: h.changedByRole,
      createdAt: h.createdAt,
    })),
  };
}

export async function cancelCustomerOrder(userId, orderId, reason) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(order.status)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled while in "${order.status}" status.`
    );
  }

  const updated = await prisma.$transaction(
    async (tx) => {
      const shouldRestore = order.inventoryDeducted && !order.inventoryRestored;

      if (shouldRestore) {
        for (const item of order.items) {
          const inv = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });
          if (inv) {
            await tx.inventory.update({
              where: { id: inv.id },
              data: { stockQuantity: { increment: item.quantity } },
            });
            await tx.inventoryMovement.create({
              data: {
                inventoryId: inv.id,
                productId: item.productId,
                changeAmount: item.quantity,
                previousQuantity: inv.stockQuantity,
                newQuantity: inv.stockQuantity + item.quantity,
                type: 'ORDER_RESTORATION',
                reason: `Cancelled Order ${order.orderNumber}`,
                createdBy: userId,
              },
            });
          }
        }
      }

      const result = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          cancellationReason: reason || 'Cancelled by customer',
          ...(shouldRestore ? { inventoryRestored: true } : {}),
          statusHistory: {
            create: {
              status: 'CANCELLED',
              previousStatus: order.status,
              note:
                reason ||
                (order.paymentStatus === 'CAPTURED'
                  ? 'Cancelled by customer (refund pending payment phase)'
                  : 'Cancelled by customer'),
              changedById: userId,
              changedByRole: 'CUSTOMER',
            },
          },
        },
        include: ORDER_INCLUDE,
      });

      return result;
    },
    { maxWait: 10000, timeout: 30000 }
  );

  return formatOrder(updated);
}

export async function requestOrderReturn(userId, orderId, reason) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.status !== 'DELIVERED') {
    throw new ApiError(400, 'Return requests are only eligible for delivered orders.');
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: 'RETURN_REQUESTED',
      returnReason: reason,
      returnRequestedAt: new Date(),
      statusHistory: {
        create: {
          status: 'RETURN_REQUESTED',
          previousStatus: order.status,
          note: reason,
          changedById: userId,
          changedByRole: 'CUSTOMER',
        },
      },
    },
    include: ORDER_INCLUDE,
  });

  return formatOrder(updated);
}

// --- Admin Order Management ---

export async function listAdminOrders({ status, search, fromDate, toDate, page = 1, limit = 10 }) {
  const where = {
    ...(status ? { status } : {}),
    ...(search
      ? {
          OR: [
            { orderNumber: { contains: search, mode: 'insensitive' } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
            { user: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
    ...(fromDate || toDate
      ? {
          createdAt: {
            ...(fromDate ? { gte: new Date(fromDate) } : {}),
            ...(toDate ? { lte: new Date(toDate) } : {}),
          },
        }
      : {}),
  };

  const skip = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    items: rows.map((r) => formatOrder(r, { includeUser: true })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminOrderById(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: ORDER_INCLUDE,
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  return formatOrder(order, { includeUser: true });
}

export async function updateAdminOrderStatus(orderId, { status, note }, adminUserId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.status === status) {
    throw new ApiError(400, `Order is already in "${status}" status.`);
  }

  if (!canTransitionStatus(order.status, status)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${order.status}" to "${status}".`
    );
  }

  const updated = await prisma.$transaction(
    async (tx) => {
      const shouldRestore =
        (status === 'CANCELLED' || status === 'RETURNED') &&
        order.inventoryDeducted &&
        !order.inventoryRestored;

      if (shouldRestore) {
        for (const item of order.items) {
          const inv = await tx.inventory.findUnique({
            where: { productId: item.productId },
          });
          if (inv) {
            await tx.inventory.update({
              where: { id: inv.id },
              data: { stockQuantity: { increment: item.quantity } },
            });
            await tx.inventoryMovement.create({
              data: {
                inventoryId: inv.id,
                productId: item.productId,
                changeAmount: item.quantity,
                previousQuantity: inv.stockQuantity,
                newQuantity: inv.stockQuantity + item.quantity,
                type: 'ORDER_RESTORATION',
                reason: `Admin marked ${status} for Order ${order.orderNumber}`,
                createdBy: adminUserId,
              },
            });
          }
        }
      }

      return tx.order.update({
        where: { id: orderId },
        data: {
          status,
          ...(shouldRestore ? { inventoryRestored: true } : {}),
          statusHistory: {
            create: {
              status,
              previousStatus: order.status,
              note: note || `Status updated to ${status}`,
              changedById: adminUserId,
              changedByRole: 'ADMIN',
            },
          },
        },
        include: ORDER_INCLUDE,
      });
    },
    { maxWait: 10000, timeout: 30000 }
  );

  return formatOrder(updated, { includeUser: true });
}

export async function getAdminOrderStats() {
  const [total, pending, processing, shipped, delivered, cancelled] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { status: 'PENDING' } }),
    prisma.order.count({ where: { status: { in: ['CONFIRMED', 'PROCESSING', 'PACKED'] } } }),
    prisma.order.count({ where: { status: { in: ['SHIPPED', 'OUT_FOR_DELIVERY'] } } }),
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.order.count({ where: { status: 'CANCELLED' } }),
  ]);

  return {
    totalOrders: total,
    pendingOrders: pending,
    processingOrders: processing,
    shippedOrders: shipped,
    deliveredOrders: delivered,
    cancelledOrders: cancelled,
  };
}
