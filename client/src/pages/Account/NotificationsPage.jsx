import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pagination } from '../../components/common/Pagination';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { useStore } from '../../context/StoreContext';
import {
  deleteNotificationApi,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/engagementService';
import { AccountShell } from './AccountShell';

export function NotificationsPage() {
  const { showToast } = useStore();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getNotifications({
        page,
        limit: 12,
        ...(unreadOnly ? { unreadOnly: 'true' } : {}),
      });
      setItems(res.data?.items || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setPagination(res.data?.pagination || { page: 1, totalPages: 1 });
    } catch (err) {
      showToast(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    await markNotificationRead(id).catch(() => {});
    await loadNotifications();
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    showToast('All notifications marked as read');
    await loadNotifications();
  };

  const handleDelete = async (id) => {
    await deleteNotificationApi(id).catch(() => {});
    showToast('Notification deleted');
    await loadNotifications();
  };

  return (
    <AccountShell title="Notifications">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
            </h1>
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => {
                  setUnreadOnly(e.target.checked);
                  setPage(1);
                }}
              />
              Unread only
            </label>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAll}>
              Mark all read
            </Button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="You're all caught up"
            description="Order updates, payment alerts, and refund notices will appear here."
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] p-4 text-sm ${
                  n.isRead ? 'bg-[var(--bg-surface)]' : 'bg-[var(--color-primary-soft)]/30'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {n.link ? (
                      <Link
                        to={n.link}
                        onClick={() => !n.isRead && handleMarkRead(n.id)}
                        className="font-semibold text-[var(--text-primary)] hover:text-[var(--color-primary)]"
                      >
                        {n.title}
                      </Link>
                    ) : (
                      <span className="font-semibold text-[var(--text-primary)]">{n.title}</span>
                    )}
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.message}</p>
                  <p className="font-mono-num mt-1 text-[11px] text-[var(--text-muted)]">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <Button variant="outline" size="sm" onClick={() => handleMarkRead(n.id)}>
                      Mark Read
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => handleDelete(n.id)}>
                    Delete
                  </Button>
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
    </AccountShell>
  );
}
