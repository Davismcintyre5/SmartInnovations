import api from '../axios';
import type { Idea, IdeaPayload, Paginated, PaginationParams } from '@/types';

export async function listMine(params?: PaginationParams & { status?: string }): Promise<Paginated<Idea>> {
  const { data } = await api.get('/innovator/ideas', { params });
  return { items: data.data, meta: data.meta };
}

export async function create(payload: IdeaPayload): Promise<Idea> {
  const { data } = await api.post('/innovator/ideas', payload);
  return data.data;
}

export async function getOwn(id: string): Promise<Idea> {
  const { data } = await api.get(`/innovator/ideas/${id}`);
  return data.data;
}

export async function update(id: string, payload: Partial<IdeaPayload>): Promise<Idea> {
  const { data } = await api.patch(`/innovator/ideas/${id}`, payload);
  return data.data;
}

export async function remove(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/innovator/ideas/${id}`);
  return data.data;
}

export async function like(id: string): Promise<{ likesCount: number; liked: boolean }> {
  const { data } = await api.post(`/innovator/ideas/${id}/like`);
  return data.data;
}

export async function unlike(id: string): Promise<{ likesCount: number; liked: boolean }> {
  const { data } = await api.delete(`/innovator/ideas/${id}/like`);
  return data.data;
}