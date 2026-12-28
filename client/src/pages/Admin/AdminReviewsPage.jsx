import { useCallback, useEffect, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../layouts/AdminLayout';
import {
  getAdminReviews,
  updateAdminReviewStatus,
} from '../../services/engagementService';

const STATUS_VARIANTS = {
  APPROVED: 'success',
  PENDING: 'warning',
  HIDDEN: 'default',
};

export function AdminReviewsPage() {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [filters, setFilters] = useState({ page: 1, status: '', search: '' });
  const [loading, setLoading] = useState(true);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 10,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      };
      const res = await getAdminReviews(params);
      setReviews(res.data?.items || []);
      setStats(res.data?.stats || null);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      showToast(err.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [filters, showToast]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleStatus = async (reviewId, status) => {
    try {
      await updateAdminReviewStatus(reviewId, status);
      showToast(`Review marked as ${status}`);
      await loadReviews();
    } catch (err) {
      showToast(err.message || 'Unable to update review status');
    }
  };

  return (
    <AdminLayout title="Reviews Moderation">
      <div className="space-y-6">
        {stats && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Total Reviews', value: stats.total },
              { label: 'Approved', value: stats.approved },
              { label: 'Pending', value: stats.pending },
              { label: 'Hidden', value: stats.hidden },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4"
              >
                <p className="text-xs text-[var(--text-muted)]">{s.label}</p>
                <p className="font-mono-num mt-1 text-lg font-bold">{s.value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            placeholder="Search reviews, products, customers..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm sm:w-72"
          />
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            className="rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="HIDDEN">Hidden</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]">
          {loading ? (
            <div className="p-8">
              <LoadingSpinner label="Loading reviews..." />
            </div>
          ) : reviews.length === 0 ? (
            <p className="p-8 text-center text-sm text-[var(--text-muted)]">No reviews found.</p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Review</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {reviews.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 text-xs font-medium">{r.product?.title || '—'}</td>
                    <td className="px-4 py-3 text-xs">
                      <p>{r.user?.name || '—'}</p>
                      <p className="text-[var(--text-muted)]">{r.user?.email || ''}</p>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-amber-500">
                      {'★'.repeat(r.rating)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-[var(--text-secondary)]">
                      {r.title && <p className="font-semibold text-[var(--text-primary)]">{r.title}</p>}
                      <p className="line-clamp-2">{r.comment}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_VARIANTS[r.status] || 'default'}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {r.status !== 'APPROVED' && (
                        <Button variant="outline" size="sm" onClick={() => handleStatus(r.id, 'APPROVED')}>
                          Approve
                        </Button>
                      )}
                      {r.status !== 'HIDDEN' && (
                        <Button variant="outline" size="sm" onClick={() => handleStatus(r.id, 'HIDDEN')}>
                          Hide
                        </Button>
                      )}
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
    </AdminLayout>
  );
}
