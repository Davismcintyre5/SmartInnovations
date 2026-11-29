import api from '../axios';
import type { Innovation, InnovationListParams, Paginated } from '@/types';

export async function listInnovations(params?: InnovationListParams): Promise<Paginated<Innovation>> {
  const { data } = await api.get('/innovations', { params });
  return { items: data.data, meta: data.meta };
}

export async function getInnovation(id: string): Promise<Innovation> {
  const { data } = await api.get(`/innovations/${id}`);
  return data.data;
}