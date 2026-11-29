import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, RefreshCw, Star, Eye } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/hooks/useToast';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryState } from '@/hooks/useQueryState';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatNumber';
import { INNOVATION_STATUSES, INNOVATION_STATUS_LABELS } from '@/utils/constants';
import * as innovationsApi from '@/api/admin/innovations';
import type { Innovation, InnovationStatus, PaginationMeta } from '@/types';

export default function InnovationsListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useQueryState('status');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Innovation[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await innovationsApi.listInnovations({
        page, limit: 20,
        status: (status as InnovationStatus) || undefined,
        q: debouncedQ || undefined,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedQ]);

  useEffect(() => { load(); }, [load]);

  const toggleFeatured = async (inn: Innovation) => {
    try {
      await innovationsApi.setFeatured(inn.id, !inn.featured);
      toast.success(inn.featured ? 'Unfeatured' : 'Featured');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Innovations</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search titles"
            leftIcon={<Search size={16} />}
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            className="w-64"
          />
          <Select
            value={status || ''}
            onChange={(e) => { setStatus((e.target.value as InnovationStatus) || null); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              ...INNOVATION_STATUSES.map((s) => ({ value: s, label: INNOVATION_STATUS_LABELS[s] })),
            ]}
            className="w-40"
          />
          <Button variant="ghost" size="icon" onClick={load} aria-label="Refresh"><RefreshCw size={16} /></Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : items.length === 0 ? (
            <EmptyState title="No innovations" description="Try adjusting filters" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">Innovation</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((inn) => (
                    <tr key={inn.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-4 py-3">
                        <button onClick={() => navigate(`/admin/innovations/${inn.id}`)} className="text-left">
                          <p className="font-medium text-gray-900 dark:text-gray-100">{inn.title}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">{inn.oneLiner}</p>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {'fullName' in inn.owner && <Avatar src={(inn.owner as any).avatarUrl} name={(inn.owner as any).fullName} size="xs" />}
                          <span className="text-gray-700 dark:text-gray-300">{'fullName' in inn.owner ? (inn.owner as any).fullName : '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={inn.status} /></td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300"><span className="inline-flex items-center gap-1"><Eye size={14} />{formatNumber(inn.views)}</span></td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(inn.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => toggleFeatured(inn)} aria-label="Toggle featured">
                          <Star size={16} className={inn.featured ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
                        </Button>
                      </td>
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