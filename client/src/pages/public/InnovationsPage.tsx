import { useCallback, useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { listFields } from '@/api/public/fields';
import { listInnovations } from '@/api/public/innovations';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryState } from '@/hooks/useQueryState';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatNumber';
import { INNOVATION_STAGES, STAGE_LABELS } from '@/utils/constants';
import type { Field, Innovation, InnovationStage, PaginationMeta } from '@/types';

export default function InnovationsPage() {
  const [items, setItems] = useState<Innovation[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [field, setField] = useQueryState('field');
  const [stage, setStage] = useQueryState('stage');
  const [loading, setLoading] = useState(true);
  const [fieldsError, setFieldsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listInnovations({
        page,
        limit: 12,
        field: field || undefined,
        stage: (stage as InnovationStage) || undefined,
        q: debouncedQ || undefined,
      });
      if (!result || !Array.isArray(result.items) || !result.meta) {
        throw new Error('Unexpected innovations response');
      }
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load innovations');
    } finally {
      setLoading(false);
    }
  }, [page, field, stage, debouncedQ]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    let active = true;
    listFields()
      .then((result) => {
        if (!Array.isArray(result)) throw new Error('Unexpected fields response');
        if (active) setFields(result);
      })
      .catch((e) => { if (active) setFieldsError(e instanceof Error ? e.message : 'Failed to load fields'); });
    return () => { active = false; };
  }, []);

  return (
    <div className="container space-y-6 py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">Explore the community</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-4xl">Innovations</h1>
        <p className="mt-3 text-gray-600 dark:text-gray-400">Discover published projects, practical solutions, and the people behind them.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-[minmax(16rem,1fr)_14rem_14rem]">
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search innovations"
          leftIcon={<Search size={16} />}
          aria-label="Search innovations"
        />
        <Select
          value={field || ''}
          onChange={(e) => { setField(e.target.value || null); setPage(1); }}
          options={[
            { value: '', label: 'All fields' },
            ...fields.map((item) => ({ value: item.id, label: item.name })),
          ]}
          aria-label="Filter by field"
        />
        <Select
          value={stage || ''}
          onChange={(e) => { setStage(e.target.value || null); setPage(1); }}
          options={[
            { value: '', label: 'All stages' },
            ...INNOVATION_STAGES.map((item) => ({ value: item, label: STAGE_LABELS[item] })),
          ]}
          aria-label="Filter by stage"
        />
      </div>

      {fieldsError && <Alert variant="danger">{fieldsError}</Alert>}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : items.length === 0 ? (
        <EmptyState title="No innovations found" description="Try another search or remove some filters." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} to={`/innovations/${item.id}`} className="group">
              <Card hover className="h-full overflow-hidden">
                {item.images[0]?.url ? (
                  <img src={item.images[0].url} alt="" className="h-52 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-52 items-center justify-center bg-brand-50 text-brand-500 dark:bg-brand-950/40">
                    <span className="text-4xl font-semibold">{item.title.charAt(0)}</span>
                  </div>
                )}
                <CardBody>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-brand-600 dark:text-brand-400">{item.field?.name || 'Innovation'}</span>
                    <span className="capitalize text-gray-500 dark:text-gray-400">{STAGE_LABELS[item.stage]}</span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{item.oneLiner}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {item.owner.fullName} · {formatDate(item.publishedAt || item.createdAt)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                      <Eye size={14} /> {formatNumber(item.views)}
                    </span>
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </div>
  );
}
