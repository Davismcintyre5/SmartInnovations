import api from '../axios';
import type { Backup, Paginated, PaginationParams } from '@/types';

export async function listBackups(params?: PaginationParams): Promise<Paginated<Backup>> {
  const { data } = await api.get('/admin/backups', { params });
  return { items: data.data, meta: data.meta };
}

export async function runBackup(payload?: {
  collections?: string[];
  emailRecipients?: string[];
  emailOnCompletion?: boolean;
}): Promise<Backup> {
  const { data } = await api.post('/admin/backups', payload || {});
  return data.data;
}

export async function restoreBackup(
  file: File,
  wipe?: boolean
): Promise<{ report: Record<string, { inserted: number; replaced: number; skipped: number }>; wipe: boolean }> {
  const form = new FormData();
  form.append('file', file);
  if (wipe) form.append('wipe', 'true');
  const { data } = await api.post('/admin/backups/restore', form);
  return data.data;
}

export async function downloadBackup(id: string): Promise<Blob> {
  const res = await api.get(`/admin/backups/${id}/download`, { responseType: 'blob' });
  return res.data as Blob;
}

export async function emailBackup(id: string, recipients: string[]): Promise<{ emailed: string[] }> {
  const { data } = await api.post(`/admin/backups/${id}/email`, { recipients });
  return data.data;
}

export async function deleteBackup(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/admin/backups/${id}`);
  return data.data;
}