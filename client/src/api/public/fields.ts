import api from '../axios';
import type { Field } from '@/types';

export async function listFields(): Promise<Field[]> {
  const { data } = await api.get('/fields');
  return data.data;
}