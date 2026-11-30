import api from '../axios';
import type { PublicInnovatorProfileResponse } from '@/types';

export async function getInnovator(id: string): Promise<PublicInnovatorProfileResponse> {
  const { data } = await api.get(`/innovators/${id}`);
  return data.data;
}
