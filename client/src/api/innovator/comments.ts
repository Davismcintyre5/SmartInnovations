import api from '../axios';
import type { Comment, CommentTargetType } from '@/types';

export async function create(payload: { targetType: CommentTargetType; targetId: string; body: string; parentComment?: string }): Promise<Comment> {
  const { data } = await api.post('/innovator/comments', payload);
  return data.data;
}

export async function update(id: string, body: string): Promise<Comment> {
  const { data } = await api.patch(`/innovator/comments/${id}`, { body });
  return data.data;
}

export async function remove(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/innovator/comments/${id}`);
  return data.data;
}