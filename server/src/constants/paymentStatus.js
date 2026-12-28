export const PAYMENT_STATUS_LIST = Object.freeze([
  'CREATED',
  'PENDING',
  'AUTHORIZED',
  'CAPTURED',
  'FAILED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
  'PARTIALLY_REFUNDED',
]);

// Payment statuses where no new payment attempt should be started
export const PAID_PAYMENT_STATUSES = Object.freeze([
  'CAPTURED',
  'REFUND_PENDING',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
]);

// Payment statuses that can be safely reused if customer re-opens Checkout
export const REUSABLE_PAYMENT_STATUSES = Object.freeze(['CREATED', 'PENDING', 'AUTHORIZED']);

// Order fulfillment statuses that are not eligible for new payment
export const NON_PAYABLE_ORDER_STATUSES = Object.freeze(['CANCELLED', 'RETURNED']);

// Rank used to avoid downgrading state on out-of-order webhooks
const PAYMENT_STATUS_RANK = Object.freeze({
  CREATED: 1,
  PENDING: 2,
  FAILED: 2,
  CANCELLED: 2,
  AUTHORIZED: 3,
  CAPTURED: 4,
  REFUND_PENDING: 5,
  PARTIALLY_REFUNDED: 6,
  REFUNDED: 7,
});

export function canAdvancePaymentStatus(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) return true;
  // Allow retrying after a failed/cancelled attempt only via a new payment record,
  // never overwrite a captured/refunded payment with a lower state.
  if (PAID_PAYMENT_STATUSES.includes(currentStatus)) {
    return (PAYMENT_STATUS_RANK[nextStatus] || 0) > (PAYMENT_STATUS_RANK[currentStatus] || 0);
  }
  return (PAYMENT_STATUS_RANK[nextStatus] || 0) >= (PAYMENT_STATUS_RANK[currentStatus] || 0);
}

export function isOrderPayable(order) {
  if (!order) return false;
  if (NON_PAYABLE_ORDER_STATUSES.includes(order.status)) return false;
  if (PAID_PAYMENT_STATUSES.includes(order.paymentStatus)) return false;
  return true;
}

export function toPaise(amount) {
  return Math.round(Number(amount) * 100);
}

export function fromPaise(paise) {
  return Number((Number(paise) / 100).toFixed(2));
}
