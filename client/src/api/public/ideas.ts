import api from '../axios';
import type { Idea, IdeaListParams, Paginated } from '@/types';

export async function listIdeas(params?: IdeaListParams): Promise<Paginated<Idea>> {
  const { data } = await api.get('/ideas', { params });
  return { items: data.data, meta: data.meta };
}

export async function getIdea(id: string): Promise<Idea> {
  const { data } = await api.get(`/ideas/${id}`);
  return data.data;
}