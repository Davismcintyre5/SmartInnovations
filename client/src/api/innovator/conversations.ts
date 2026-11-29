import api from '../axios';
import type { Conversation, ConversationDetail, Message, Paginated, PaginationParams, StartConversationPayload } from '@/types';

export async function list(params?: PaginationParams): Promise<Paginated<Conversation>> {
  const { data } = await api.get('/innovator/conversations', { params });
  return { items: data.data, meta: data.meta };
}

export async function getOrCreate(payload: StartConversationPayload): Promise<Conversation> {
  const { data } = await api.post('/innovator/conversations', payload);
  return data.data;
}

export async function getOne(id: string, params?: PaginationParams): Promise<ConversationDetail> {
  const { data } = await api.get(`/innovator/conversations/${id}`, { params });
  return data.data;
}

export async function archive(id: string): Promise<{ archived: boolean }> {
  const { data } = await api.patch(`/innovator/conversations/${id}/archive`);
  return data.data;
}

export async function remove(id: string): Promise<{ deleted: boolean }> {
  const { data } = await api.delete(`/innovator/conversations/${id}`);
  return data.data;
}

export async function sendMessage(id: string, body: string): Promise<Message> {
  const { data } = await api.post(`/innovator/conversations/${id}/messages`, { body });
  return data.data;
}

export async function markRead(id: string): Promise<{ marked: boolean }> {
  const { data } = await api.patch(`/innovator/conversations/${id}/read`);
  return data.data;
}