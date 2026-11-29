import api from '../axios';
import type { AdminUserListParams, MeResponse, Paginated, User, UserRole } from '@/types';

export interface DeleteUserResult {
  mode: 'keep-content' | 'delete-all';
  mediaCleanupFailures: number;
}

export async function listUsers(params?: AdminUserListParams): Promise<Paginated<User>> {
  const { data } = await api.get('/admin/users', { params });
  return { items: data.data, meta: data.meta };
}

export async function getUser(id: string): Promise<MeResponse> {
  const { data } = await api.get(`/admin/users/${id}`);
  return data.data;
}

export async function deleteUser(
  id: string,
  mode: DeleteUserResult['mode']
): Promise<DeleteUserResult> {
  const { data } = await api.delete(`/admin/users/${id}`, { data: { mode } });
  return data.data;
}

export async function approveUser(id: string): Promise<User> {
  const { data } = await api.patch(`/admin/users/${id}/approve`);
  return data.data;
}

export async function rejectUser(id: string, reason: string): Promise<User> {
  const { data } = await api.patch(`/admin/users/${id}/reject`, { reason });
  return data.data;
}

export async function inactivateUser(id: string): Promise<User> {
  const { data } = await api.patch(`/admin/users/${id}/inactivate`);
  return data.data;
}

export async function reactivateUser(id: string): Promise<User> {
  const { data } = await api.patch(`/admin/users/${id}/reactivate`);
  return data.data;
}

export async function changeUserRole(id: string, role: UserRole): Promise<User> {
  const { data } = await api.patch(`/admin/users/${id}/role`, { role });
  return data.data;
}