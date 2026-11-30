import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, Send, Inbox, X } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useToast } from '@/hooks/useToast';
import * as collaborationsApi from '@/api/innovator/collaborations';
import { formatDateTime } from '@/utils/formatDate';
import type { CollaborationRequest, CollaborationStatus, PaginationMeta } from '@/types';

export default function CollaborationsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('inbox');
  const [items, setItems] = useState<CollaborationRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, limit: 12, status: status as CollaborationStatus || undefined };
      const result = tab === 'inbox'
        ? await collaborationsApi.inbox(params)
        : await collaborationsApi.sent(params);
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load collaborations');
    } finally {
      setLoading(false);
    }
  }, [tab, page, status]);

  useEffect(() => { void load(); }, [load]);

  const respond = async (request: CollaborationRequest, nextStatus: 'accepted' | 'declined') => {
    setActing(request.id);
    try {
      await collaborationsApi.respond(request.id, nextStatus);
      toast.success(nextStatus === 'accepted' ? 'Collaboration accepted' : 'Collaboration declined');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not update request');
    } finally {
      setActing(null);
    }
  };

  const statusVariant = (value: CollaborationStatus) => value === 'accepted' ? 'success' : value === 'declined' ? 'danger' : 'warning';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Collaborations</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Review requests and manage partnerships.</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh collaborations"><RefreshCw size={16} /></Button>
      </div>

      <Tabs value={tab} onValueChange={(value) => { setTab(value); setPage(1); }}>
        <TabsList>
          <TabsTrigger value="inbox"><span className="inline-flex items-center gap-1"><Inbox size={15} /> Inbox</span></TabsTrigger>
          <TabsTrigger value="sent"><span className="inline-flex items-center gap-1"><Send size={15} /> Sent</span></TabsTrigger>
        </TabsList>
        <TabsContent value="inbox"><div /></TabsContent>
        <TabsContent value="sent"><div /></TabsContent>
      </Tabs>

      <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, { value: 'pending', label: 'Pending' }, { value: 'accepted', label: 'Accepted' }, { value: 'declined', label: 'Declined' }]} className="w-full sm:w-44" />

      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={tab === 'inbox' ? <Inbox size={28} /> : <Send size={28} />} title={`No ${tab} requests`} description="Collaboration requests will appear here." />
      ) : (
        <div className="grid gap-4">
          {items.map((request) => {
            const person = tab === 'inbox' ? request.fromUser : request.toUser;
            return (
              <Card key={request.id}>
                <CardBody>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar src={person.avatarUrl} name={person.fullName} size="md" />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 dark:text-gray-100">{person.fullName}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{person.profession || 'Innovator'}</p>
                        <p className="mt-2 text-sm font-medium text-brand-600 dark:text-brand-400">Re: {request.innovation.title}</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{request.message}</p>
                      </div>
                    </div>
                    <Badge variant={statusVariant(request.status)}>{request.status}</Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(request.createdAt)}</span>
                    {tab === 'inbox' && request.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" loading={acting === request.id} onClick={() => void respond(request, 'declined')}><X size={15} /> Decline</Button>
                        <Button size="sm" loading={acting === request.id} onClick={() => void respond(request, 'accepted')}><Check size={15} /> Accept</Button>
                      </div>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
      {meta && meta.totalPages > 1 && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </div>
  );
}
