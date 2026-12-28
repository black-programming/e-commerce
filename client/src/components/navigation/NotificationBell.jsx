import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  deleteNotificationApi,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/engagementService';
import { Dropdown } from '../ui/Dropdown';

export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const loadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await getUnreadNotificationCount();
      setUnreadCount(res.data?.unreadCount || 0);
    } catch {
      // Ignore transient error
    }
  }, [isAuthenticated]);

  const loadList = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await getNotifications({ page: 1, limit: 8 });
      setItems(res.data?.items || []);
      setUnreadCount(res.data?.unreadCount || 0);
      setLoaded(true);
    } catch {
      // Ignore transient error
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadCount();
  }, [loadCount]);

  if (!isAuthenticated) return null;

  const handleMarkRead = async (id) => {
    await markNotificationRead(id).catch(() => {});
    await loadList();
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {});
    await loadList();
  };

  const handleDelete = async (id) => {
    await deleteNotificationApi(id).catch(() => {});
    await loadList();
  };

  return (
    <Dropdown
      align="right"
      trigger={
        <button
          type="button"
          onClick={loadList}
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          {unreadCount > 0 && (
            <span className="font-mono-num absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-danger)] px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      }
    >
      <div className="w-72 p-2 text-xs">
        <div className="mb-2 flex items-center justify-between border-b border-[var(--border-default)] pb-2">
          <span className="font-semibold text-[var(--text-primary)]">Notifications</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>
        {!loaded ? (
          <p className="py-4 text-center text-[var(--text-muted)]">Loading...</p>
        ) : items.length === 0 ? (
          <p className="py-4 text-center text-[var(--text-muted)]">No notifications yet.</p>
        ) : (
          <div className="max-h-72 space-y-1.5 overflow-y-auto">
            {items.map((n) => (
              <div
                key={n.id}
                className={`rounded-[var(--radius-sm)] p-2 ${
                  n.isRead ? 'bg-transparent' : 'bg-[var(--color-primary-soft)]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  {n.link ? (
                    <Link
                      to={n.link}
                      onClick={() => !n.isRead && handleMarkRead(n.id)}
                      className="font-medium text-[var(--text-primary)] hover:text-[var(--color-primary)]"
                    >
                      {n.title}
                    </Link>
                  ) : (
                    <span className="font-medium text-[var(--text-primary)]">{n.title}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(n.id)}
                    aria-label="Delete notification"
                    className="text-[var(--text-muted)] hover:text-[var(--color-danger)] cursor-pointer"
                  >
                    ×
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{n.message}</p>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="mt-1 text-[10px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 border-t border-[var(--border-default)] pt-2 text-center">
          <Link
            to="/account/notifications"
            className="text-[11px] font-medium text-[var(--color-primary)] hover:underline"
          >
            View all notifications →
          </Link>
        </div>
      </div>
    </Dropdown>
  );
}
