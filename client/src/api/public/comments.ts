import api from '../axios';
import type { Comment, CommentListParams, Paginated } from '@/types';

export async function listComments(params: CommentListParams): Promise<Paginated<Comment>> {
  const { data } = await api.get('/comments', { params });
  return { items: data.data, meta: data.meta };
}