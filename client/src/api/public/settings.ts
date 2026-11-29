import api from '../axios';
import type { PublicSettings } from '@/types';

export async function getPublicSettings(): Promise<PublicSettings> {
  const { data } = await api.get('/settings/public');
  return data.data;
}