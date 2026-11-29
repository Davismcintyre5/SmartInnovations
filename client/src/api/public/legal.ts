import api from '../axios';
import type { LegalDocument, LegalDocumentSummary } from '@/types';

export async function listLegalDocs(): Promise<LegalDocumentSummary[]> {
  const { data } = await api.get('/legal');
  return data.data;
}

export async function getLegalDoc(slug: string): Promise<LegalDocument> {
  const { data } = await api.get(`/legal/${slug}`);
  return data.data;
}