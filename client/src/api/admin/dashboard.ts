import api from '../axios';
import type { AdminStats } from '@/types';

export async function getStats(): Promise<AdminStats> {
  const { data } = await api.get('/admin/stats');
  return data.data;
}