import { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { formatRelative } from '@/utils/formatRelative';
import { truncate } from '@/utils/truncate';
import { cn } from '@/utils/cn';
import * as convApi from '@/api/admin/conversations';
import type { Conversation, Message, PaginationMeta } from '@/types';

export default function ConversationsPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [compose, setCompose] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await convApi.listConversations({ page, limit: 20 });
      setItems(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const openConversation = async (c: Conversation) => {
    setSelected(c);
    setMsgLoading(true);
    try {
      const detail = await convApi.getConversation(c.id);
      setMessages((detail as any).messages ?? []);
    } catch {
      setMessages([]);
    } finally {
      setMsgLoading(false);
    }
  };

  const handleSend = async () => {
    if (!selected || !compose.trim()) return;
    setSending(true);
    try {
      const msg = await convApi.sendMessage(selected.id, compose.trim());
      setMessages((prev) => [...prev, msg]);
      setCompose('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSending(false);
    }
  };

  const otherParty = (c: Conversation) => c.participants.find((p) => p.id !== user?.id) ?? c.participants[0];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Conversations</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardBody className="p-0 max-h-[70vh] overflow-y-auto">
            {loading ? <div className="flex justify-center py-12"><Spinner /></div> :
              items.length === 0 ? <EmptyState icon={<MessageSquare />} title="No conversations" /> : (
                <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((c) => {
                    const other = otherParty(c);
                    return (
                      <li key={c.id}>
                        <button onClick={() => openConversation(c)} className={cn('w-full px-3 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-900', selected?.id === c.id && 'bg-gray-100 dark:bg-gray-800')}>
                          <div className="flex items-center gap-2">
                            <Avatar src={other.avatarUrl} name={other.fullName} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{other.fullName}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{c.lastMessage ? truncate(c.lastMessage.body, 50) : '—'}</p>
                            </div>
                            {c.lastMessageAt && <span className="text-[10px] text-gray-400 whitespace-nowrap">{formatRelative(c.lastMessageAt)}</span>}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          {!selected ? (
            <CardBody><EmptyState title="Select a conversation" description="Pick one on the left" /></CardBody>
          ) : (
            <>
              <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                <Avatar src={otherParty(selected).avatarUrl} name={otherParty(selected).fullName} size="sm" />
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{otherParty(selected).fullName}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{selected.subject || 'Conversation'}</p>
                </div>
              </div>
              <CardBody className="max-h-[55vh] overflow-y-auto space-y-3">
                {msgLoading ? <div className="flex justify-center py-8"><Spinner /></div> :
                  messages.map((m) => {
                    const mine = m.sender.id === user?.id;
                    return (
                      <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                        <div className={cn('max-w-[70%] rounded-lg px-3 py-2 text-sm', mine ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100')}>
                          {m.body}
                        </div>
                      </div>
                    );
                  })}
              </CardBody>
              <div className="border-t border-gray-200 p-3 dark:border-gray-800 flex gap-2">
                <Input value={compose} onChange={(e) => setCompose(e.target.value)} placeholder="Type a message" onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} />
                <Button onClick={handleSend} loading={sending} disabled={!compose.trim()} size="icon"><Send size={16} /></Button>
              </div>
            </>
          )}
        </Card>
      </div>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </div>
  );
}