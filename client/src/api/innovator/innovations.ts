import api from '../axios';
import type { Innovation, InnovationPayload, Paginated, PaginationParams } from '@/types';

export async function listMine(params?: PaginationParams & { status?: string }): Promise<Paginated<Innovation>> {
  const { data } = await api.get('/innovator/innovations', { params });
  return { items: data.data, meta: data.meta };
}

export async function create(payload: InnovationPayload): Promise<Innovation> {
  const { data } = await api.post('/innovator/innovations', payload);
  return data.data;
}

export async function getOwn(id: string): Promise<Innovation> {
  const { data } = await api.get(`/innovator/innovations/${id}`);
  return data.data;
}

export async function update(id: string, payload: Partial<InnovationPayload>): Promise<Innovation> {
  const { data } = await api.patch(`/innovator/innovations/${id}`, payload);
  return data.data;
}

export async function remove(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/innovator/innovations/${id}`);
  return data.data;
}

export async function submitForReview(id: string): Promise<Innovation> {
  const { data } = await api.post(`/innovator/innovations/${id}/submit`);
  return data.data;
}

export async function uploadImages(id: string, files: File[]): Promise<Innovation> {
  const form = new FormData();
  files.forEach((f) => form.append('images', f));
  const { data } = await api.post(`/innovator/innovations/${id}/images`, form);
  return data.data;
}

export async function removeImage(id: string, publicId: string): Promise<Innovation> {
  const { data } = await api.delete(`/innovator/innovations/${id}/images/${publicId}`);
  return data.data;
}

export async function reorderImages(id: string, order: string[]): Promise<Innovation> {
  const { data } = await api.patch(`/innovator/innovations/${id}/images/order`, { order });
  return data.data;
}

export async function suggestTags(text: string): Promise<{ tags: string[] }> {
  const { data } = await api.post('/innovator/innovations/suggest-tags', { text });
  return data.data;
}