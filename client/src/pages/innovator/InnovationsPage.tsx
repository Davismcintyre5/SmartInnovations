import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Eye, Image as ImageIcon, Plus, RefreshCw } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import * as innovationsApi from '@/api/innovator/innovations';
import { INNOVATION_STATUSES, INNOVATION_STATUS_LABELS, STAGE_LABELS } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatNumber';
import type { Innovation, PaginationMeta } from '@/types';

const PAGE_SIZE = 12;

export default function InnovationsPage() {
  const [items, setItems] = useState<Innovation[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await innovationsApi.listMine({
        page,
        limit: PAGE_SIZE,
        status: status || undefined,
      });
      if (!result || !Array.isArray(result.items) || !result.meta) {
        throw new Error('Unexpected innovations response');
      }
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load your innovations');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { void load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My innovations</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage your projects, add images, and submit drafts for review.
          </p>
        </div>
        <Link
          to="/portal/innovations/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-500 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-600"
        >
          <Plus size={16} /> New innovation
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All statuses' },
            ...INNOVATION_STATUSES.map((value) => ({
              value,
              label: INNOVATION_STATUS_LABELS[value],
            })),
          ]}
          aria-label="Filter innovations by status"
          className="w-full sm:w-48"
        />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => void load()}
          aria-label="Refresh innovations"
        >
          <RefreshCw size={16} />
        </Button>
      </div>

      {error && (
        <Alert variant="danger" title="Could not load innovations">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>Try again</Button>
          </div>
        </Alert>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ImageIcon size={28} />}
          title={status ? 'No innovations with this status' : 'Your innovation journey starts here'}
          description={status
            ? 'Choose another status filter or create a new innovation.'
            : 'Create a draft to share your project with the community.'}
          action={
            <Link
              to="/portal/innovations/new"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand-500 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-600"
            >
              <Plus size={16} /> Create an innovation
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} to={`/portal/innovations/${item.id}`} className="group">
              <Card hover className="h-full overflow-hidden">
                {item.images[0]?.url ? (
                  <img
                    src={item.images[0].url}
                    alt=""
                    loading="lazy"
                    className="h-48 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-brand-50 text-brand-500 dark:bg-brand-950/30">
                    <ImageIcon size={32} />
                  </div>
                )}
                <CardBody>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-brand-600 dark:text-brand-400">
                        {item.field?.name ?? 'No field'}
                      </p>
                      <h2 className="mt-1 truncate text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                        {item.title}
                      </h2>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={item.status} />
                      {item.pendingRevision?.status === 'pending' && (
                        <Badge variant="warning">Update pending</Badge>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 min-h-10 text-sm text-gray-600 dark:text-gray-400">
                    {item.oneLiner}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline">{STAGE_LABELS[item.stage]}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                      <Eye size={14} /> {formatNumber(item.views)}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={13} /> {formatDate(item.createdAt)}
                    </span>
                    <span>{item.images.length}/6 images</span>
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}
