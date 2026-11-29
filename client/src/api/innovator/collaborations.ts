import api from '../axios';
import type { CollaborationRequest, CollaborationStatus, Paginated, PaginationParams } from '@/types';

export async function create(payload: { innovationId: string; message: string }): Promise<CollaborationRequest> {
  const { data } = await api.post('/innovator/collaborations', payload);
  return data.data;
}

export async function inbox(params?: PaginationParams & { status?: CollaborationStatus }): Promise<Paginated<CollaborationRequest>> {
  const { data } = await api.get('/innovator/collaborations/inbox', { params });
  return { items: data.data, meta: data.meta };
}

export async function sent(params?: PaginationParams & { status?: CollaborationStatus }): Promise<Paginated<CollaborationRequest>> {
  const { data } = await api.get('/innovator/collaborations/sent', { params });
  return { items: data.data, meta: data.meta };
}

export async function getOne(id: string): Promise<CollaborationRequest> {
  const { data } = await api.get(`/innovator/collaborations/${id}`);
  return data.data;
}

export async function respond(id: string, status: 'accepted' | 'declined'): Promise<CollaborationRequest> {
  const { data } = await api.patch(`/innovator/collaborations/${id}`, { status });
  return data.data;
}