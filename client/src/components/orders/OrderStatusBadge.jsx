import { Badge } from '../ui/Badge';

const ORDER_VARIANTS = {
  PENDING: 'warning',
  CONFIRMED: 'primary',
  PROCESSING: 'primary',
  PACKED: 'primary',
  SHIPPED: 'primary',
  OUT_FOR_DELIVERY: 'primary',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  RETURN_REQUESTED: 'warning',
  RETURNED: 'default',
};

const PAYMENT_VARIANTS = {
  CREATED: 'default',
  PENDING: 'warning',
  AUTHORIZED: 'primary',
  CAPTURED: 'success',
  FAILED: 'danger',
  CANCELLED: 'danger',
  REFUND_PENDING: 'warning',
  PARTIALLY_REFUNDED: 'warning',
  REFUNDED: 'default',
};

export function formatStatusLabel(status) {
  return String(status || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function OrderStatusBadge({ status }) {
  return (
    <Badge variant={ORDER_VARIANTS[status] || 'default'}>
      {formatStatusLabel(status)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }) {
  return (
    <Badge variant={PAYMENT_VARIANTS[status] || 'default'}>
      Payment: {formatStatusLabel(status)}
    </Badge>
  );
}
