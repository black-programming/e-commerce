import { useCallback, useEffect, useState } from 'react';
import { PaymentStatusBadge } from '../../components/orders/OrderStatusBadge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Modal } from '../../components/ui/Modal';
import { Pagination } from '../../components/common/Pagination';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  getAdminPaymentById,
  getAdminPayments,
  getAdminPaymentStats,
  initiateAdminRefund,
} from '../../services/adminPaymentService';
import { formatPrice } from '../../utils/formatters';

const PAYMENT_STATUSES = [
  '',
  'CREATED',
  'PENDING',
  'AUTHORIZED',
  'CAPTURED',
  'FAILED',
  'CANCELLED',
  'REFUND_PENDING',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
];

export function AdminPaymentsPage() {
  const { showToast } = useStore();
  const [stats, setStats] = useState(null);
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ page: 1, status: '', search: '' });
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refunding, setRefunding] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 10,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      };
      const [statsRes, listRes] = await Promise.all([
        getAdminPaymentStats(),
        getAdminPayments(params),
      ]);
      setStats(statsRes.data);
      setPayments(listRes.data || []);
      setPagination(listRes.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showToast(err.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openDetails = async (paymentId) => {
    setDetailLoading(true);
    setRefundAmount('');
    setRefundReason('');
    try {
      const res = await getAdminPaymentById(paymentId);
      setSelected(res.data);
    } catch (err) {
      showToast(err.message || 'Failed to load payment details');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    if (!selected || refunding) return;
    setRefunding(true);
    try {
      const payload = {
        ...(refundAmount ? { amount: Number(refundAmount) } : {}),
        ...(refundReason.trim() ? { reason: refundReason.trim() } : {}),
      };
      await initiateAdminRefund(selected.id, payload);
      showToast('Refund initiated successfully');
      const refreshed = await getAdminPaymentById(selected.id);
      setSelected(refreshed.data);
      setRefundAmount('');
      setRefundReason('');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Refund failed');
    } finally {
      setRefunding(false);
    }
  };

  return (
    <AdminLayout title="Payments & Refunds">
      <div className="space-y-6">
        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: 'Total Payments', value: stats.totalPayments },
              { label: 'Captured', value: stats.successfulPayments },
              { label: 'Pending', value: stats.pendingPayments },
              { label: 'Failed', value: stats.failedPayments },
              { label: 'Refunded', value: stats.refundedPayments },
              { label: 'Captured Amount', value: formatPrice(stats.totalCapturedAmount) },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
              >
                <p className="text-xs text-[var(--text-muted)]">{card.label}</p>
                <p className="font-mono-num mt-1 text-lg font-bold text-[var(--text-primary)]">
                  {card.value}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search payment ID or order #..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm sm:w-72"
          />
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
          >
            {PAYMENT_STATUSES.map((st) => (
              <option key={st || 'all'} value={st}>
                {st ? st.replace(/_/g, ' ') : 'All Statuses'}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          {loading ? (
            <div className="p-8">
              <LoadingSpinner label="Loading payments..." />
            </div>
          ) : payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--text-muted)]">No payments found.</p>
          ) : (
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Payment ID</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {payments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-[var(--bg-subtle)]/50">
                    <td className="px-4 py-3 font-mono-num text-xs">
                      {pay.gatewayPaymentId || pay.gatewayOrderId}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs font-medium">
                      {pay.order?.orderNumber || pay.orderId}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-[var(--text-primary)]">
                        {pay.order?.user?.name || '—'}
                      </p>
                      <p className="text-[var(--text-muted)]">{pay.order?.user?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 font-mono-num font-semibold">
                      {formatPrice(pay.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase">{pay.method || '—'}</td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={pay.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                      {new Date(pay.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => openDetails(pay.id)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
        />
      </div>

      {/* Payment Details & Refund Modal */}
      <Modal
        isOpen={Boolean(selected) || detailLoading}
        onClose={() => setSelected(null)}
        title={selected ? `Payment ${selected.gatewayPaymentId || selected.gatewayOrderId}` : 'Payment Details'}
        maxWidth="max-w-xl"
      >
        {detailLoading || !selected ? (
          <LoadingSpinner label="Loading payment details..." />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono-num text-xs text-[var(--text-muted)]">
                  Order: {selected.order?.orderNumber}
                </p>
                <p className="font-mono-num text-base font-bold">
                  {formatPrice(selected.amount)} ({selected.currency})
                </p>
                {selected.refundedAmount > 0 && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Refunded: {formatPrice(selected.refundedAmount)}
                  </p>
                )}
              </div>
              <PaymentStatusBadge status={selected.status} />
            </div>

            {selected.failureReason && (
              <div className="rounded bg-rose-50 px-3 py-2 text-xs text-rose-800">
                Failure: {selected.failureReason}
              </div>
            )}

            {selected.refunds?.length > 0 && (
              <div>
                <h3 className="mb-1.5 text-xs font-semibold uppercase text-[var(--text-muted)]">
                  Refunds
                </h3>
                <div className="space-y-1.5">
                  {selected.refunds.map((r) => (
                    <div
                      key={r.id}
                      className="flex justify-between rounded border border-[var(--border-default)] px-3 py-2 text-xs"
                    >
                      <span className="font-mono-num">{r.gatewayRefundId}</span>
                      <span>
                        {formatPrice(r.amount)} • {r.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selected.events?.length > 0 && (
              <div>
                <h3 className="mb-1.5 text-xs font-semibold uppercase text-[var(--text-muted)]">
                  Audit Events
                </h3>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {selected.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex justify-between rounded bg-[var(--bg-subtle)] px-3 py-1.5 text-xs"
                    >
                      <span>{ev.eventType}</span>
                      <span className="text-[var(--text-muted)]">{ev.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {['CAPTURED', 'PARTIALLY_REFUNDED'].includes(selected.status) && (
              <form
                onSubmit={handleRefund}
                className="space-y-3 border-t border-[var(--border-default)] pt-4"
              >
                <h3 className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                  Initiate Refund
                </h3>
                <Input
                  label="Refund Amount (blank = full remaining)"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder={String(selected.amount - (selected.refundedAmount || 0))}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />
                <Input
                  label="Reason"
                  placeholder="e.g. Customer return approved"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                />
                <Button type="submit" variant="danger" size="sm" isLoading={refunding}>
                  Process Refund
                </Button>
              </form>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
