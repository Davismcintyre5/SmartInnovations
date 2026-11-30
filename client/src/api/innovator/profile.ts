import api from '../axios';
import type { MeResponse, InnovatorStats, User } from '@/types';

export interface ProfileUpdatePayload {
  fullName?: string;
  location?: string;
  phone?: string;
  whatsapp?: string;
  profession?: string;
  field?: string | null;
  bio?: string;
  skills?: string[];
  linkedinUrl?: string;
  portfolioUrl?: string;
}

export async function getProfile(): Promise<MeResponse> {
  const { data } = await api.get('/innovator/profile');
  return data.data;
}

export async function updateProfile(payload: ProfileUpdatePayload): Promise<User> {
  const { data } = await api.patch('/innovator/profile', payload);
  return data.data;
}

export async function uploadAvatar(file: File): Promise<{ avatarUrl: string }> {
  const form = new FormData();
  form.append('avatar', file);
  const { data } = await api.post('/innovator/profile/avatar', form);
  return data.data;
}

export async function removeAvatar(): Promise<{ removed: boolean }> {
  const { data } = await api.delete('/innovator/profile/avatar');
  return data.data;
}

export async function getMyStats(): Promise<InnovatorStats> {
  const { data } = await api.get('/innovator/profile/stats');
  return data.data;
}