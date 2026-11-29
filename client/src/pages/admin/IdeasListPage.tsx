import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Heart } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryState } from '@/hooks/useQueryState';
import { formatDate } from '@/utils/formatDate';
import { IDEA_STATUSES, IDEA_STATUS_LABELS } from '@/utils/constants';
import * as ideasApi from '@/api/admin/ideas';
import type { Idea, IdeaStatus, PaginationMeta } from '@/types';

export default function IdeasListPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useQueryState('status');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Idea[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await ideasApi.listIdeas({ page, limit: 20, status: (status as IdeaStatus) || undefined, q: debouncedQ || undefined });
      setItems(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedQ]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Ideas</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Input placeholder="Search ideas" leftIcon={<Search size={16} />} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="w-64" />
          <Select value={status || ''} onChange={(e) => { setStatus((e.target.value as IdeaStatus) || null); setPage(1); }} options={[{ value: '', label: 'All statuses' }, ...IDEA_STATUSES.map((s) => ({ value: s, label: IDEA_STATUS_LABELS[s] }))]} className="w-40" />
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? <div className="flex justify-center py-12"><Spinner /></div> : items.length === 0 ? <EmptyState title="No ideas" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">Idea</th>
                    <th className="px-4 py-3">Author</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Likes</th>
                    <th className="px-4 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((idea) => (
                    <tr key={idea.id} className="hover:bg-gray-50 dark:hover:bg-gray-900 cursor-pointer" onClick={() => navigate(`/admin/ideas/${idea.id}`)}>
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{idea.title}</td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{'fullName' in idea.author ? (idea.author as any).fullName : '—'}</td>
                      <td className="px-4 py-3"><StatusBadge status={idea.status} /></td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300"><span className="inline-flex items-center gap-1"><Heart size={14} />{idea.likesCount}</span></td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(idea.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </div>
  );
}