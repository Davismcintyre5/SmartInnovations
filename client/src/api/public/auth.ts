import api from '../axios';
import type { AuthResponse, LoginPayload, RegisterPayload, MeResponse } from '@/types';

export async function register(payload: RegisterPayload) {
  const { data } = await api.post('/auth/register', payload);
  return data.data;
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  const { data } = await api.post('/auth/login', payload);
  return data.data;
}

export async function refresh(): Promise<{ accessToken: string }> {
  const { data } = await api.post('/auth/refresh');
  return data.data;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

export async function me(): Promise<MeResponse> {
  const { data } = await api.get('/auth/me');
  return data.data;
}

export async function changePassword(payload: { currentPassword: string; newPassword: string }) {
  const { data } = await api.patch('/auth/password', payload);
  return data.data;
}

export async function forgotPassword(payload: { email: string }) {
  const { data } = await api.post('/auth/forgot-password', payload);
  return data.data;
}

export async function resetPassword(payload: { token: string; newPassword: string }) {
  const { data } = await api.post('/auth/reset-password', payload);
  return data.data;
}

export async function verifyEmail(payload: { token: string }) {
  const { data } = await api.post('/auth/verify-email', payload);
  return data.data;
}

export async function resendVerification() {
  const { data } = await api.post('/auth/resend-verification');
  return data.data;
}