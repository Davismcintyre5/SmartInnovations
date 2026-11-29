import api from '../axios';
import type { AdminBackupSettings, SiteSettings } from '@/types';

export async function getSiteSettings(): Promise<SiteSettings> {
  const { data } = await api.get('/admin/settings/site');
  return data.data;
}

export async function updateSiteSettings(payload: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data } = await api.patch('/admin/settings/site', payload);
  return data.data;
}

export async function getBackupSettings(): Promise<AdminBackupSettings> {
  const { data } = await api.get('/admin/settings/backup');
  return data.data;
}

export async function updateBackupSettings(
  payload: Partial<AdminBackupSettings['backup']>
): Promise<AdminBackupSettings> {
  const { data } = await api.patch('/admin/settings/backup', payload);
  return data.data;
}