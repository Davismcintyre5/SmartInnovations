import api from '../axios';
import type { Field } from '@/types';

export async function listFields(): Promise<Field[]> {
  const { data } = await api.get('/admin/fields');
  return data.data;
}

export async function createField(payload: { name: string; description?: string; sortOrder?: number }): Promise<Field> {
  const { data } = await api.post('/admin/fields', payload);
  return data.data;
}

export async function updateField(id: string, payload: Partial<Field>): Promise<Field> {
  const { data } = await api.patch(`/admin/fields/${id}`, payload);
  return data.data;
}

export async function deleteField(id: string): Promise<Field> {
  const { data } = await api.delete(`/admin/fields/${id}`);
  return data.data;
}

export async function reactivateField(id: string): Promise<Field> {
  const { data } = await api.patch(`/admin/fields/${id}/reactivate`);
  return data.data;
}

export async function reorderFields(order: string[]): Promise<{ updated: number }> {
  const { data } = await api.patch('/admin/fields/reorder', { order });
  return data.data;
}