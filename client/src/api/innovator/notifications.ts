import api from '../axios';
import type { Notification, Paginated, PaginationParams } from '@/types';

export async function list(params?: PaginationParams & { read?: boolean }): Promise<Paginated<Notification>> {
  const { data } = await api.get('/innovator/notifications', { params });
  return { items: data.data, meta: data.meta };
}

export async function unreadCount(): Promise<{ count: number }> {
  const { data } = await api.get('/innovator/notifications/unread-count');
  return data.data;
}

export async function markAllRead(): Promise<{ modified: number }> {
  const { data } = await api.patch('/innovator/notifications/read-all');
  return data.data;
}

export async function markRead(id: string): Promise<Notification> {
  const { data } = await api.patch(`/innovator/notifications/${id}/read`);
  return data.data;
}