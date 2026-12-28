import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PackageIcon } from '../../assets/icons/Icons';
import { Pagination } from '../../components/common/Pagination';
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/orders/OrderStatusBadge';
import { Button } from '../../components/ui/Button';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Select } from '../../components/ui/Select';
import { useStore } from '../../context/StoreContext';
import { cancelOrder, getMyOrders } from '../../services/orderService';
import { formatPrice } from '../../utils/formatters';
import { FALLBACK_PRODUCT_IMAGE } from '../../utils/productAdapter';
import { AccountShell } from './AccountShell';

const CANCELLABLE = new Set(['PENDING', 'CONFIRMED', 'PROCESSING']);

export function OrdersPage() {
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyOrders({
        status: statusFilter || undefined,
        page,
        limit: 8,
      });
      setOrders(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Unable to load your orders.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelOrder(cancelTarget.id, 'Cancelled by customer from order history');
      showToast(`Order ${cancelTarget.orderNumber} cancelled`);
      setCancelTarget(null);
      await loadOrders();
    } catch (err) {
      showToast(err.message || 'Unable to cancel order');
    }
  };

  return (
    <AccountShell title="Order History">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Order History</h1>
          <Select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'CONFIRMED', label: 'Confirmed' },
              { value: 'PROCESSING', label: 'Processing' },
              { value: 'PACKED', label: 'Packed' },
              { value: 'SHIPPED', label: 'Shipped' },
              { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
              { value: 'DELIVERED', label: 'Delivered' },
              { value: 'CANCELLED', label: 'Cancelled' },
              { value: 'RETURN_REQUESTED', label: 'Return Requested' },
              { value: 'RETURNED', label: 'Returned' },
            ]}
            className="min-w-44"
          />
        </div>

        {error && (
          <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadOrders}>
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading your orders..." />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<PackageIcon className="h-6 w-6" />}
            title="No orders found"
            description="When you place an order, it will appear here with real-time tracking history."
            actionLabel="Start Shopping"
            onAction={() => navigate('/shop')}
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-4">
                  <div>
                    <p className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Placed on {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <OrderStatusBadge status={order.status} />
                    <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {formatPrice(order.total)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 3).map((item) => (
                        <img
                          key={item.id}
                          src={item.productImage || FALLBACK_PRODUCT_IMAGE}
                          alt={item.productName}
                          onError={(e) => {
                            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                          }}
                          className="h-11 w-11 rounded-[var(--radius-sm)] border-2 border-[var(--bg-surface)] bg-[var(--bg-subtle)] object-cover"
                        />
                      ))}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      <p className="font-medium text-[var(--text-primary)]">
                        {order.items[0]?.productName}
                        {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}
                      </p>
                      <p>{order.items.reduce((s, i) => s + i.quantity, 0)} item(s)</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/account/orders/${order.id}`}>
                      <Button variant="outline" size="sm">
                        View Details &amp; Track
                      </Button>
                    </Link>
                    {CANCELLABLE.has(order.status) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCancelTarget(order)}
                        className="text-[var(--color-danger)]"
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />
      </div>

      <ConfirmationDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel Order"
        message={`Cancel order ${cancelTarget?.orderNumber}? Deducted inventory will be restored safely.`}
        confirmLabel="Cancel Order"
      />
    </AccountShell>
  );
}
