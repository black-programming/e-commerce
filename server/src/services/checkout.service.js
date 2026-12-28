import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { getAddressById } from './address.service.js';
import { validateCouponForSubtotal } from './coupon.service.js';
import { calculateShippingFeePaise, getShippingMethods } from './shipping.service.js';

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

/**
 * Validates customer's cart, delivery address, shipping method, and optional coupon
 * against authoritative PostgreSQL data. Does NOT create an order or deduct inventory.
 */
export async function validateCheckout(userId, { addressId, shippingMethod = 'STANDARD', couponCode }) {
  // 1. Validate selected address ownership
  const address = await getAddressById(userId, addressId);

  // 2. Load customer's cart with live product & inventory state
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

  // 3. Validate every item's availability & stock and calculate subtotal in integer paise
  let subtotalPaise = 0;
  const verifiedItems = [];

  for (const item of cart.items) {
    const product = item.product;
    const categoryActive =
      product.category && product.category.isActive && !product.category.deletedAt;

    if (!product.isActive || product.deletedAt || !categoryActive) {
      throw new ApiError(
        400,
        `"${product.title}" is no longer available. Please remove it from your cart.`
      );
    }

    const availableStock = product.inventory?.stockQuantity ?? 0;
    if (availableStock <= 0) {
      throw new ApiError(
        400,
        `"${product.title}" is currently out of stock. Please remove it from your cart.`
      );
    }

    if (item.quantity > availableStock) {
      throw new ApiError(
        400,
        `Only ${availableStock} unit(s) of "${product.title}" available (you requested ${item.quantity}).`
      );
    }

    const unitPricePaise = toPaise(product.price);
    const lineSubtotalPaise = unitPricePaise * item.quantity;
    subtotalPaise += lineSubtotalPaise;

    verifiedItems.push({
      cartItemId: item.id,
      productId: product.id,
      title: product.title,
      sku: product.sku,
      brand: product.brand,
      image: product.images?.[0]?.url || null,
      quantity: item.quantity,
      unitPrice: fromPaise(unitPricePaise),
      lineSubtotal: fromPaise(lineSubtotalPaise),
    });
  }

  // 4. Validate optional coupon against authoritative subtotal
  let discountPaise = 0;
  let appliedCoupon = null;

  if (couponCode && couponCode.trim()) {
    const couponResult = await validateCouponForSubtotal({
      code: couponCode,
      subtotalPaise,
      userId,
    });
    discountPaise = couponResult.discountPaise;
    appliedCoupon = couponResult.coupon;
  }

  const subtotalAfterDiscountPaise = Math.max(0, subtotalPaise - discountPaise);

  // 5. Calculate authoritative shipping fee
  const { method: selectedShipping, feePaise: shippingFeePaise } = calculateShippingFeePaise(
    shippingMethod,
    subtotalAfterDiscountPaise
  );

  // 6. Apply tax ONLY when configured via environment variable
  const taxRatePercent = getConfiguredTaxRatePercent();
  const taxPaise =
    taxRatePercent > 0 ? Math.round((subtotalAfterDiscountPaise * taxRatePercent) / 100) : 0;

  const totalPaise = subtotalAfterDiscountPaise + shippingFeePaise + taxPaise;

  return {
    items: verifiedItems,
    address,
    shippingMethod: selectedShipping,
    availableShippingMethods: getShippingMethods(),
    appliedCoupon,
    subtotal: fromPaise(subtotalPaise),
    discount: fromPaise(discountPaise),
    shippingFee: fromPaise(shippingFeePaise),
    tax: fromPaise(taxPaise),
    taxRatePercent,
    total: fromPaise(totalPaise),
    currency: 'INR',
  };
}
