import { useCallback, useEffect, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { SearchBar } from '../../components/common/SearchBar';
import {
  formatStatusLabel,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '../../components/orders/OrderStatusBadge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  getAdminOrders,
  getAdminOrderStats,
  updateAdminOrderStatus,
} from '../../services/adminOrderService';
import { formatPrice } from '../../utils/formatters';

const NEXT_TRANSITIONS = {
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
};

export function AdminOrdersPage() {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    fromDate: '',
    toDate: '',
    page: 1,
  });

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [ordRes, statsRes] = await Promise.all([
        getAdminOrders({
          search: filters.search || undefined,
          status: filters.status || undefined,
          fromDate: filters.fromDate || undefined,
          toDate: filters.toDate || undefined,
          page: filters.page,
          limit: 10,
        }),
        getAdminOrderStats(),
      ]);
      setOrders(ordRes.data || []);
      setPagination(ordRes.pagination || { page: 1, totalPages: 1 });
      setStats(statsRes.data || null);
    } catch (err) {
      showToast(err.message || 'Unable to load orders');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    const allowed = NEXT_TRANSITIONS[order.status] || [];
    setNextStatus(allowed[0] || '');
    setStatusNote('');
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedOrder || !nextStatus) return;
    setUpdating(true);
    try {
      await updateAdminOrderStatus(selectedOrder.id, {
        status: nextStatus,
        note: statusNote.trim() || undefined,
      });
      showToast(`Order ${selectedOrder.orderNumber} updated to ${nextStatus}`);
      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      showToast(err.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout title="Order Management">
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {[
            { label: 'Total', value: stats?.totalOrders ?? '—' },
            { label: 'Pending', value: stats?.pendingOrders ?? '—' },
            { label: 'Processing', value: stats?.processingOrders ?? '—' },
            { label: 'Shipped', value: stats?.shippedOrders ?? '—' },
            { label: 'Delivered', value: stats?.deliveredOrders ?? '—' },
            { label: 'Cancelled', value: stats?.cancelledOrders ?? '—' },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
            >
              <p className="text-xs font-medium text-[var(--text-muted)] uppercase">{c.label}</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {c.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 md:grid-cols-4">
          <SearchBar
            value={filters.search}
            onChange={(val) => setFilters((prev) => ({ ...prev, search: val, page: 1 }))}
            placeholder="Order #, customer name or email..."
          />
          <Select
            aria-label="Filter order status"
            value={filters.status}
            onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
            options={[
              { value: '', label: 'All Statuses' },
              ...Object.keys(NEXT_TRANSITIONS).map((st) => ({
                value: st,
                label: formatStatusLabel(st),
              })),
            ]}
          />
          <Input
            type="date"
            aria-label="From date"
            value={filters.fromDate}
            onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value, page: 1 }))}
          />
          <Input
            type="date"
            aria-label="To date"
            value={filters.toDate}
            onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value, page: 1 }))}
          />
        </div>

        {loading ? (
          <LoadingSpinner label="Loading orders..." />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="font-mono-num px-4 py-3 font-semibold">{order.orderNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {order.customer?.name || order.shippingAddress?.fullName}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{order.customer?.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="font-mono-num px-4 py-3 font-bold">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => openOrderModal(order)}>
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        />
      </div>

      {/* Manage Order Modal */}
      <Modal
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Manage ${selectedOrder?.orderNumber || ''}`}
        maxWidth="max-w-lg"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <PaymentStatusBadge status={selectedOrder.paymentStatus} />
              <OrderStatusBadge status={selectedOrder.status} />
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--border-default)] p-3 text-xs">
              <p className="font-semibold text-[var(--text-primary)]">
                Ship to: {selectedOrder.shippingAddress?.fullName}
              </p>
              <p className="text-[var(--text-secondary)]">
                {selectedOrder.shippingAddress?.addressLine1}, {selectedOrder.shippingAddress?.city},{' '}
                {selectedOrder.shippingAddress?.state} – {selectedOrder.shippingAddress?.postalCode}
              </p>
            </div>

            {(NEXT_TRANSITIONS[selectedOrder.status] || []).length > 0 ? (
              <form onSubmit={handleUpdateStatus} className="space-y-3 border-t border-[var(--border-default)] pt-4">
                <Select
                  label="Update Status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  options={(NEXT_TRANSITIONS[selectedOrder.status] || []).map((st) => ({
                    value: st,
                    label: formatStatusLabel(st),
                  }))}
                />
                <Input
                  label="Admin Note (Optional)"
                  placeholder="e.g. Dispatched via warehouse #2"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
                <div className="flex justify-end gap-2 pt-1">
                  <Button variant="outline" size="sm" onClick={() => setSelectedOrder(null)}>
                    Close
                  </Button>
                  <Button type="submit" size="sm" disabled={updating}>
                    {updating ? 'Updating...' : 'Save Status'}
                  </Button>
                </div>
              </form>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                This order is in a terminal state and cannot transition further.
              </p>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
