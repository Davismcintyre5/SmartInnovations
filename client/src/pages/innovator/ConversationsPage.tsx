import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Archive, MessageSquare, Send } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import * as conversationsApi from '@/api/innovator/conversations';
import { formatDateTime } from '@/utils/formatDate';
import type { Conversation, ConversationDetail, Message } from '@/types';

export default function ConversationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { fullUser } = useAuth();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Conversation[]>([]);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const result = await conversationsApi.list({ page: 1, limit: 50 });
      setItems(result.items);
      if (!id && result.items[0]) navigate(`/portal/conversations/${result.items[0].id}`, { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load conversations');
    } finally {
      setLoadingList(false);
    }
  }, [id, navigate]);

  useEffect(() => { void loadList(); }, [loadList]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoadingDetail(true);
    setError(null);
    conversationsApi.getOne(id, { page: 1, limit: 100 })
      .then((result) => {
        if (active) {
          setDetail(result);
          void conversationsApi.markRead(id);
        }
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load conversation'); })
      .finally(() => { if (active) setLoadingDetail(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [detail?.messages]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !body.trim()) return;
    setSending(true);
    try {
      const message = await conversationsApi.sendMessage(id, body.trim());
      setDetail((current) => current ? { ...current, messages: [...current.messages, message] } : current);
      setBody('');
      await loadList();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const archive = async () => {
    if (!id) return;
    setArchiving(true);
    try {
      await conversationsApi.archive(id);
      toast.success('Conversation archived');
      navigate('/portal/conversations', { replace: true });
      await loadList();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to archive conversation');
    } finally {
      setArchiving(false);
    }
  };

  const otherPerson = detail?.conversation.participants.find((person) => person.id !== fullUser?.id);

  return (
    <div className="grid min-h-[620px] overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="border-b border-gray-200 dark:border-gray-800 lg:border-b-0 lg:border-r">
        <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800"><h1 className="font-semibold text-gray-900 dark:text-gray-100">Conversations</h1></div>
        {loadingList ? <div className="flex justify-center py-10"><Spinner /></div> : items.length === 0 ? (
          <div className="p-4"><EmptyState icon={<MessageSquare size={24} />} title="No conversations" description="Accepted collaboration requests create conversations." /></div>
        ) : (
          <div className="max-h-[580px] overflow-y-auto">
            {items.map((conversation) => {
              const person = conversation.participants.find((participant) => participant.id !== fullUser?.id);
              return (
                <button key={conversation.id} onClick={() => navigate(`/portal/conversations/${conversation.id}`)} className={`flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900 ${id === conversation.id ? 'bg-brand-50 dark:bg-brand-950/20' : ''}`}>
                  <Avatar src={person?.avatarUrl} name={person?.fullName || 'User'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{person?.fullName || conversation.subject || 'Conversation'}</p>
                    <p className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">{conversation.lastMessage?.body || 'No messages yet'}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      <section className="flex min-h-[520px] flex-col">
        {!id ? (
          <div className="flex flex-1 items-center justify-center p-6"><EmptyState icon={<MessageSquare size={28} />} title="Select a conversation" description="Choose a conversation to read and reply." /></div>
        ) : loadingDetail ? (
          <div className="flex flex-1 items-center justify-center"><Spinner /></div>
        ) : error ? (
          <div className="p-4"><Alert variant="danger">{error}</Alert></div>
        ) : detail ? (
          <>
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <Avatar src={otherPerson?.avatarUrl} name={otherPerson?.fullName || 'User'} size="sm" />
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{otherPerson?.fullName || detail.conversation.subject}</p>
                  {detail.conversation.innovation && <p className="text-xs text-gray-500 dark:text-gray-400">{detail.conversation.innovation.title}</p>}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => void archive()} loading={archiving} aria-label="Archive conversation"><Archive size={16} /></Button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {detail.messages.map((message: Message) => {
                const own = message.sender.id === fullUser?.id;
                return (
                  <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-lg px-3 py-2 ${own ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'}`}>
                      <p className="whitespace-pre-wrap text-sm">{message.body}</p>
                      <p className={`mt-1 text-right text-[10px] ${own ? 'text-brand-100' : 'text-gray-500 dark:text-gray-400'}`}>{formatDateTime(message.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={send} className="flex items-end gap-2 border-t border-gray-200 p-3 dark:border-gray-800">
              <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={2} placeholder="Write a message..." onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(event as unknown as FormEvent); } }} />
              <Button type="submit" size="icon" loading={sending} aria-label="Send message"><Send size={16} /></Button>
            </form>
          </>
        ) : null}
      </section>
    </div>
  );
}
