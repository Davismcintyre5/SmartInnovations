import api from '../axios';
import type { Idea, IdeaPayload, IdeaStatus, Paginated, PaginationParams } from '@/types';

export async function listIdeas(params?: PaginationParams & { status?: IdeaStatus; field?: string; q?: string }): Promise<Paginated<Idea>> {
  const { data } = await api.get('/admin/ideas', { params });
  return { items: data.data, meta: data.meta };
}

export async function getIdea(id: string): Promise<Idea> {
  const { data } = await api.get(`/admin/ideas/${id}`);
  return data.data;
}

export async function updateIdea(id: string, payload: Partial<IdeaPayload>): Promise<Idea> {
  const { data } = await api.patch(`/admin/ideas/${id}`, payload);
  return data.data;
}

export async function updateIdeaStatus(id: string, payload: { status: IdeaStatus; reason?: string }): Promise<Idea> {
  const { data } = await api.patch(`/admin/ideas/${id}/status`, payload);
  return data.data;
}

export async function deleteIdea(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/admin/ideas/${id}`);
  return data.data;
}