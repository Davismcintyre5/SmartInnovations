import api from '../axios';
import type { LegalDocument, LegalSection } from '@/types';

export async function listLegal(): Promise<LegalDocument[]> {
  const { data } = await api.get('/admin/legal');
  return data.data;
}

export async function createLegal(payload: { slug: string; title: string; summary?: string; sections: LegalSection[]; version?: string; effectiveDate?: string }): Promise<LegalDocument> {
  const { data } = await api.post('/admin/legal', payload);
  return data.data;
}

export async function updateLegal(id: string, payload: Partial<LegalDocument>): Promise<LegalDocument> {
  const { data } = await api.patch(`/admin/legal/${id}`, payload);
  return data.data;
}

export async function removeLegal(id: string): Promise<LegalDocument> {
  const { data } = await api.delete(`/admin/legal/${id}`);
  return data.data;
}

export async function reactivateLegal(id: string): Promise<LegalDocument> {
  const { data } = await api.patch(`/admin/legal/${id}/reactivate`);
  return data.data;
}