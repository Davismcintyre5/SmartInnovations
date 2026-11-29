import api from '../axios';
import type { Conversation, Message, Paginated, PaginationParams, StartConversationPayload } from '@/types';

export async function listConversations(params?: PaginationParams): Promise<Paginated<Conversation>> {
  const { data } = await api.get('/admin/conversations', { params });
  return { items: data.data, meta: data.meta };
}

export async function createConversation(payload: StartConversationPayload): Promise<Conversation> {
  const { data } = await api.post('/admin/conversations', payload);
  return data.data;
}

export async function getConversation(id: string): Promise<Conversation> {
  const { data } = await api.get(`/admin/conversations/${id}`);
  return data.data;
}

export async function sendMessage(id: string, body: string): Promise<Message> {
  const { data } = await api.post(`/admin/conversations/${id}/messages`, { body });
  return data.data;
}