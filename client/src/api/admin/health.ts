import api from '../axios';
import type { AdminHealth } from '@/types';

export async function getHealth(): Promise<AdminHealth> {
  const { data } = await api.get('/admin/health');
  return data.data;
}