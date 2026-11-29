import api from '../axios';
import type { AuthResponse, LoginPayload, MeResponse } from '@/types';

export async function adminLogin(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post('/admin/auth/login', payload);
  return data.data;
}

export async function adminRefresh(): Promise<{ accessToken: string }> {
  const { data } = await api.post('/admin/auth/refresh');
  return data.data;
}

export async function adminLogout(): Promise<void> {
  await api.post('/admin/auth/logout');
}

export async function adminMe(): Promise<MeResponse> {
  const { data } = await api.get('/admin/auth/me');
  return data.data;
}

export async function adminChangePassword(payload: { currentPassword: string; newPassword: string }) {
  const { data } = await api.patch('/admin/auth/password', payload);
  return data.data;
}