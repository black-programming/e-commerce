import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

function toPaise(val) {
  return Math.round(Number(val || 0) * 100);
}

function fromPaise(paise) {
  return Number((paise / 100).toFixed(2));
}

export async function listAvailableCoupons() {
  const now = new Date();
  const coupons = await prisma.coupon.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      startsAt: { lte: now },
      expiresAt: { gte: now },
    },
    select: {
      id: true,
      code: true,
      discountType: true,
      discountValue: true,
      minOrderAmount: true,
      maxDiscountAmount: true,
      usageLimit: true,
      usedCount: true,
      expiresAt: true,
    },
    orderBy: { expiresAt: 'asc' },
  });

  return coupons
    .filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit)
    .map((c) => ({
      id: c.id,
      code: c.code,
      discountType: c.discountType,
      discountValue: Number(c.discountValue),
      minOrderAmount: Number(c.minOrderAmount),
      maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null,
      expiresAt: c.expiresAt,
    }));
}

function serializeAdminCoupon(c) {
  return {
    id: c.id,
    code: c.code,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    minOrderAmount: Number(c.minOrderAmount),
    maxDiscountAmount: c.maxDiscountAmount !== null ? Number(c.maxDiscountAmount) : null,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    startsAt: c.startsAt,
    expiresAt: c.expiresAt,
    isActive: c.isActive,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export async function listAdminCoupons() {
  const rows = await prisma.coupon.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  return rows.map(serializeAdminCoupon);
}

export async function createCoupon(payload) {
  const startsAt = new Date(payload.startsAt);
  const expiresAt = new Date(payload.expiresAt);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
    throw new ApiError(400, 'Expiration date must be after start date.');
  }
  if (payload.discountType === 'PERCENTAGE' && payload.discountValue > 100) {
    throw new ApiError(400, 'Percentage discount cannot exceed 100%.');
  }

  const existing = await prisma.coupon.findUnique({ where: { code: payload.code } });
  if (existing && !existing.deletedAt) {
    throw new ApiError(409, `Coupon code "${payload.code}" already exists.`);
  }

  const coupon = await prisma.coupon.create({
    data: {
      code: payload.code,
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      minOrderAmount: payload.minOrderAmount ?? 0,
      maxDiscountAmount: payload.maxDiscountAmount ?? null,
      usageLimit: payload.usageLimit ?? null,
      startsAt,
      expiresAt,
      isActive: payload.isActive ?? true,
    },
  });
  return serializeAdminCoupon(coupon);
}

export async function updateCoupon(id, payload) {
  const existing = await prisma.coupon.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    throw new ApiError(404, 'Coupon not found.');
  }

  const nextStartsAt = payload.startsAt ? new Date(payload.startsAt) : existing.startsAt;
  const nextExpiresAt = payload.expiresAt ? new Date(payload.expiresAt) : existing.expiresAt;
  if (nextExpiresAt <= nextStartsAt) {
    throw new ApiError(400, 'Expiration date must be after start date.');
  }

  const nextType = payload.discountType ?? existing.discountType;
  const nextValue = payload.discountValue ?? Number(existing.discountValue);
  if (nextType === 'PERCENTAGE' && nextValue > 100) {
    throw new ApiError(400, 'Percentage discount cannot exceed 100%.');
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(payload.code !== undefined ? { code: payload.code } : {}),
      ...(payload.discountType !== undefined ? { discountType: payload.discountType } : {}),
      ...(payload.discountValue !== undefined ? { discountValue: payload.discountValue } : {}),
      ...(payload.minOrderAmount !== undefined ? { minOrderAmount: payload.minOrderAmount } : {}),
      ...(payload.maxDiscountAmount !== undefined ? { maxDiscountAmount: payload.maxDiscountAmount } : {}),
      ...(payload.usageLimit !== undefined ? { usageLimit: payload.usageLimit } : {}),
      ...(payload.startsAt !== undefined ? { startsAt: nextStartsAt } : {}),
      ...(payload.expiresAt !== undefined ? { expiresAt: nextExpiresAt } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
  });
  return serializeAdminCoupon(coupon);
}

export async function deleteCoupon(id) {
  const existing = await prisma.coupon.findFirst({ where: { id, deletedAt: null } });
  if (!existing) {
    throw new ApiError(404, 'Coupon not found.');
  }
  await prisma.coupon.update({
    where: { id },
    data: { deletedAt: new Date(), isActive: false },
  });
  return { id, deleted: true };
}

/**
 * Validates a coupon code against an authoritative integer-paise subtotal.
 * Returns { coupon, discountPaise, discountAmount }.
 */
export async function validateCouponForSubtotal({ code, subtotalPaise, userId }) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    throw new ApiError(400, 'Coupon code is required.');
  }

  const coupon = await prisma.coupon.findFirst({
    where: { code: normalized, deletedAt: null },
  });

  if (!coupon) {
    throw new ApiError(404, `Coupon code "${normalized}" is invalid.`);
  }

  if (!coupon.isActive) {
    throw new ApiError(400, `Coupon "${normalized}" is currently inactive.`);
  }

  const now = new Date();
  if (coupon.startsAt > now) {
    throw new ApiError(400, `Coupon "${normalized}" is not active yet.`);
  }

  if (coupon.expiresAt < now) {
    throw new ApiError(400, `Coupon "${normalized}" has expired.`);
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${normalized}" has reached its usage limit.`);
  }

  if (userId && coupon.usageLimit !== null) {
    const userPriorUses = await prisma.order.count({
      where: {
        couponId: coupon.id,
        userId,
        status: { not: 'CANCELLED' },
      },
    });
    if (userPriorUses > 0 && coupon.usageLimit === 1) {
      throw new ApiError(400, `Coupon "${normalized}" has already been used.`);
    }
  }

  const minOrderPaise = toPaise(coupon.minOrderAmount);
  if (subtotalPaise < minOrderPaise) {
    throw new ApiError(
      400,
      `Minimum order amount of ₹${fromPaise(minOrderPaise)} required for coupon "${normalized}".`
    );
  }

  let discountPaise = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountPaise = Math.round((subtotalPaise * Number(coupon.discountValue)) / 100);
    if (coupon.maxDiscountAmount !== null) {
      discountPaise = Math.min(discountPaise, toPaise(coupon.maxDiscountAmount));
    }
  } else {
    discountPaise = toPaise(coupon.discountValue);
  }

  discountPaise = Math.min(discountPaise, subtotalPaise);

  return {
    coupon: {
      id: coupon.id,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      minOrderAmount: Number(coupon.minOrderAmount),
      maxDiscountAmount:
        coupon.maxDiscountAmount !== null ? Number(coupon.maxDiscountAmount) : null,
    },
    discountPaise,
    discountAmount: fromPaise(discountPaise),
  };
}
