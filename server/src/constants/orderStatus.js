export const ORDER_STATUS_LIST = Object.freeze([
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
]);

export const VALID_ORDER_TRANSITIONS = Object.freeze({
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['PACKED', 'CANCELLED'],
  PACKED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: ['RETURN_REQUESTED'],
  RETURN_REQUESTED: ['RETURNED', 'DELIVERED'],
  CANCELLED: [],
  RETURNED: [],
});

export const CUSTOMER_CANCELLABLE_STATUSES = Object.freeze([
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
]);

export const TRACKING_STAGES = Object.freeze([
  { status: 'PENDING', label: 'Order Placed' },
  { status: 'CONFIRMED', label: 'Order Confirmed' },
  { status: 'PROCESSING', label: 'Processing' },
  { status: 'PACKED', label: 'Packed' },
  { status: 'SHIPPED', label: 'Shipped' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
]);

export function canTransitionStatus(fromStatus, toStatus) {
  const allowed = VALID_ORDER_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}
