import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { Pagination } from '@/components/ui/Pagination';
import { useToast } from '@/hooks/useToast';
import { useUnreadCount, UNREAD_COUNT_REFRESH_EVENT } from '@/hooks/useUnreadCount';
import { formatDateTime } from '@/utils/formatDate';
import * as notificationsApi from '@/api/innovator/notifications';
import type { Notification, PaginationMeta } from '@/types';

export default function NotificationsPage() {
  const toast = useToast();
  const { count } = useUnreadCount();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await notificationsApi.list({ page, limit: 20 });
      setNotifications(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void load(); }, [load]);

  const markRead = async (notification: Notification) => {
    if (notification.read) return;
    setActing(notification.id);
    try {
      const updated = await notificationsApi.markRead(notification.id);
      setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item));
      window.dispatchEvent(new Event(UNREAD_COUNT_REFRESH_EVENT));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to mark notification as read');
    } finally {
      setActing(null);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      const result = await notificationsApi.markAllRead();
      setNotifications((current) => current.map((item) => (
        item.read ? item : { ...item, read: true, readAt: new Date().toISOString() }
      )));
      window.dispatchEvent(new Event(UNREAD_COUNT_REFRESH_EVENT));
      toast.success(result.modified ? 'All notifications marked as read' : 'No unread notifications');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to mark notifications as read');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Notifications</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {count} unread notification{count === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh notifications">
            <RefreshCw size={16} />
          </Button>
          <Button variant="outline" onClick={markAllRead} loading={markingAll} disabled={count === 0}>
            <CheckCheck size={16} /> Mark all read
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : notifications.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Bell size={24} />}
                title="No notifications yet"
                description="New account updates and activity will appear here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={`flex flex-wrap items-start justify-between gap-3 px-4 py-4 ${
                    notification.read ? '' : 'bg-brand-50/50 dark:bg-brand-950/20'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-medium text-gray-900 dark:text-gray-100">
                        {notification.title || 'Notification'}
                      </h2>
                      {!notification.read && (
                        <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                          Unread
                        </span>
                      )}
                    </div>
                    {notification.body && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                        {notification.body}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.read && (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={acting === notification.id}
                      onClick={() => void markRead(notification)}
                    >
                      Mark read
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </div>
  );
}
