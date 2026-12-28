import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/orders/OrderStatusBadge';
import { OrderTrackingTimeline } from '../../components/orders/OrderTrackingTimeline';
import { PayNowButton } from '../../components/payments/PayNowButton';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { Input } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { useStore } from '../../context/StoreContext';
import {
  cancelOrder,
  getOrderById,
  getOrderTracking,
  requestOrderReturn,
} from '../../services/orderService';
import { getOrderPaymentSummary } from '../../services/paymentService';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { AccountShell } from './AccountShell';

const CANCELLABLE = new Set(['PENDING', 'CONFIRMED', 'PROCESSING']);

export function OrderDetailsPage() {
  const { id } = useParams();
  const { showToast } = useStore();

  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [paymentError, setPaymentError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordRes, trkRes, payRes] = await Promise.all([
        getOrderById(id),
        getOrderTracking(id),
        getOrderPaymentSummary(id).catch(() => null),
      ]);
      setOrder(ordRes.data);
      setTracking(trkRes.data);
      setPaymentSummary(payRes?.data || null);
    } catch (err) {
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    try {
      await cancelOrder(id, 'Cancelled by customer');
      showToast('Order cancelled');
      await loadOrder();
    } catch (err) {
      showToast(err.message || 'Unable to cancel order');
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (returnReason.trim().length < 5) return;
    try {
      await requestOrderReturn(id, returnReason.trim());
      showToast('Return request submitted');
      setReturnOpen(false);
      setReturnReason('');
      await loadOrder();
    } catch (err) {
      showToast(err.message || 'Unable to submit return request');
    }
  };

  return (
    <AccountShell title={order?.orderNumber || 'Order Details'}>
      {loading ? (
        <LoadingSpinner label="Loading order details..." />
      ) : error || !order ? (
        <div className="rounded-[var(--radius-lg)] border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error || 'Order not found.'}
          <div className="mt-4">
            <Link to="/account/orders">
              <Button variant="outline" size="sm">
                Back to Orders
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono-num text-lg font-bold text-[var(--text-primary)]">
                {order.orderNumber}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Placed on {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PaymentStatusBadge status={order.paymentStatus} />
              <OrderStatusBadge status={order.status} />
            </div>
          </div>

          {/* Items Snapshot */}
          <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-4 text-sm font-semibold text-[var(--text-primary)]">Order Items</h2>
            <div className="divide-y divide-[var(--border-default)]">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center gap-4 py-3 text-sm">
                  <img
                    src={item.productImage || FALLBACK_PRODUCT_IMAGE}
                    alt={item.productName}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                    }}
                    className="h-14 w-14 shrink-0 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--text-primary)]">{item.productName}</p>
                    <p className="font-mono-num text-xs text-[var(--text-muted)]">
                      {item.productSku ? `SKU: ${item.productSku} • ` : ''}
                      {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-mono-num font-bold">{formatPrice(item.subtotal)}</p>
                </div>
              ))}
            </div>

            <dl className="mt-4 space-y-2 border-t border-[var(--border-default)] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Subtotal</dt>
                <dd className="font-mono-num">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">
                    Discount {order.couponCode ? `(${order.couponCode})` : ''}
                  </dt>
                  <dd className="font-mono-num text-[var(--color-success)]">
                    -{formatPrice(order.discount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">
                  Shipping ({order.shippingMethod})
                </dt>
                <dd className="font-mono-num">
                  {order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}
                </dd>
              </div>
              {order.tax > 0 && (
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Tax</dt>
                  <dd className="font-mono-num">{formatPrice(order.tax)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-[var(--border-default)] pt-2 text-base font-bold">
                <dt>Total ({order.currency})</dt>
                <dd className="font-mono-num">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          {/* Delivery Address Snapshot */}
          <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 text-sm">
            <h2 className="mb-2 font-semibold text-[var(--text-primary)]">
              Delivery Address Snapshot
            </h2>
            <p className="font-medium text-[var(--text-primary)]">
              {order.shippingAddress?.fullName}
            </p>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {order.shippingAddress?.addressLine1}
              {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ''}
              <br />
              {order.shippingAddress?.city}, {order.shippingAddress?.state} –{' '}
              {order.shippingAddress?.postalCode}, {order.shippingAddress?.country}
            </p>
            <p className="font-mono-num mt-1 text-xs text-[var(--text-muted)]">
              {order.shippingAddress?.phone}
            </p>
          </section>

          {/* Payment Details & Razorpay Checkout */}
          <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[var(--text-primary)]">Payment</h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {paymentSummary?.latestPayment
                    ? `Ref: ${paymentSummary.latestPayment.gatewayPaymentId || paymentSummary.latestPayment.gatewayOrderId}`
                    : 'No payment attempt recorded yet.'}
                </p>
                {paymentSummary?.latestPayment?.method && (
                  <p className="mt-0.5 text-xs uppercase text-[var(--text-secondary)]">
                    Method: {paymentSummary.latestPayment.method}
                  </p>
                )}
              </div>
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>

            {(paymentError || paymentSummary?.latestPayment?.failureReason) &&
              order.paymentStatus !== 'CAPTURED' && (
                <div className="mt-3 rounded-[var(--radius-sm)] border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                  {paymentError || paymentSummary.latestPayment.failureReason}
                </div>
              )}

            {paymentSummary?.latestPayment?.refunds?.length > 0 && (
              <div className="mt-4 border-t border-[var(--border-default)] pt-3">
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Refund History
                </p>
                <div className="space-y-1.5 text-xs">
                  {paymentSummary.latestPayment.refunds.map((rf) => (
                    <div
                      key={rf.id}
                      className="flex items-center justify-between rounded bg-[var(--bg-subtle)] px-3 py-1.5"
                    >
                      <span className="font-mono-num text-[var(--text-secondary)]">
                        {rf.gatewayRefundId}
                      </span>
                      <span className="font-semibold">
                        {formatPrice(rf.amount)} • {rf.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {paymentSummary?.canPay && (
              <div className="mt-4">
                <PayNowButton
                  orderId={order.id}
                  orderNumber={order.orderNumber}
                  amount={order.total}
                  isRetry={['FAILED', 'CANCELLED'].includes(
                    paymentSummary?.latestPayment?.status
                  )}
                  onSuccess={async () => {
                    setPaymentError('');
                    await loadOrder();
                  }}
                  onError={(msg) => setPaymentError(msg)}
                />
              </div>
            )}
          </section>

          {/* Tracking Timeline */}
          <section className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
            <h2 className="mb-5 text-sm font-semibold text-[var(--text-primary)]">
              Order Tracking Timeline
            </h2>
            <OrderTrackingTimeline tracking={tracking} />
          </section>

          <div className="flex flex-wrap gap-3">
            <Link to="/shop">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
            {CANCELLABLE.has(order.status) && (
              <Button variant="danger" onClick={() => setCancelOpen(true)}>
                Cancel Order
              </Button>
            )}
            {order.status === 'DELIVERED' && (
              <Button variant="outline" onClick={() => setReturnOpen(true)}>
                Request Return
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancel}
        title="Cancel Order"
        message={`Cancel order ${order?.orderNumber}?`}
        confirmLabel="Cancel Order"
      />

      <Modal
        isOpen={returnOpen}
        onClose={() => setReturnOpen(false)}
        title="Request Order Return"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <Input
            label="Reason for Return *"
            placeholder="e.g. Damaged packaging, wrong item..."
            required
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setReturnOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>
    </AccountShell>
  );
}
