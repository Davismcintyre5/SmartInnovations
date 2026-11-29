import api from '../axios';
import type { UserSettings } from '@/types';

export async function getMySettings(): Promise<UserSettings> {
  const { data } = await api.get('/innovator/settings');
  return data.data;
}

export async function updateMySettings(payload: Partial<UserSettings>): Promise<UserSettings> {
  const { data } = await api.patch('/innovator/settings', payload);
  return data.data;
}