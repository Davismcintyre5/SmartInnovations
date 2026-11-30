import api from '../axios';
import type { AdminInnovationListParams, Innovation, InnovationPayload, InnovationStatus, Paginated } from '@/types';

export async function listInnovations(params?: AdminInnovationListParams): Promise<Paginated<Innovation>> {
  const { data } = await api.get('/admin/innovations', { params });
  return { items: data.data, meta: data.meta };
}

export async function getInnovation(id: string): Promise<Innovation> {
  const { data } = await api.get(`/admin/innovations/${id}`);
  return data.data;
}

export async function updateInnovation(id: string, payload: Partial<InnovationPayload>): Promise<Innovation> {
  const { data } = await api.patch(`/admin/innovations/${id}`, payload);
  return data.data;
}

export async function updateInnovationStatus(id: string, payload: { status: InnovationStatus; reason?: string }): Promise<Innovation> {
  const { data } = await api.patch(`/admin/innovations/${id}/status`, payload);
  return data.data;
}

export async function resolveInnovationRevision(
  id: string,
  payload: { decision: 'approve' | 'reject'; reason?: string }
): Promise<{ innovation: Innovation; mediaCleanupFailures: number }> {
  const { data } = await api.patch(`/admin/innovations/${id}/revision`, payload);
  return data.data;
}

export async function setFeatured(id: string, featured: boolean): Promise<Innovation> {
  const { data } = await api.patch(`/admin/innovations/${id}/feature`, { featured });
  return data.data;
}

export async function uploadImages(id: string, files: File[]): Promise<Innovation> {
  const form = new FormData();
  files.forEach((f) => form.append('images', f));
  const { data } = await api.post(`/admin/innovations/${id}/images`, form);
  return data.data;
}

export async function removeImage(id: string, publicId: string): Promise<Innovation> {
  const { data } = await api.delete(`/admin/innovations/${id}/images/${publicId}`);
  return data.data;
}

export async function deleteInnovation(id: string): Promise<{ deleted: boolean; mediaCleanupFailures: number }> {
  const { data } = await api.delete(`/admin/innovations/${id}`);
  return data.data;
}