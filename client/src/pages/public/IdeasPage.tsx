import { useCallback, useEffect, useState } from 'react';
import { Heart, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { listFields } from '@/api/public/fields';
import { listIdeas } from '@/api/public/ideas';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryState } from '@/hooks/useQueryState';
import { formatDate } from '@/utils/formatDate';
import type { Field, Idea, PaginationMeta } from '@/types';

export default function IdeasPage() {
  const [items, setItems] = useState<Idea[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [field, setField] = useQueryState('field');
  const [loading, setLoading] = useState(true);
  const [fieldsError, setFieldsError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listIdeas({
        page,
        limit: 12,
        field: field || undefined,
        q: debouncedQ || undefined,
      });
      if (!result || !Array.isArray(result.items) || !result.meta) {
        throw new Error('Unexpected ideas response');
      }
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load ideas');
    } finally {
      setLoading(false);
    }
  }, [page, field, debouncedQ]);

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
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">A spark can become a solution</p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-4xl">Community ideas</h1>
        <p className="mt-3 text-gray-600 dark:text-gray-400">Browse early concepts and inspiration shared by the community.</p>
      </header>

      <div className="grid gap-3 md:grid-cols-[minmax(16rem,1fr)_14rem]">
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search ideas"
          leftIcon={<Search size={16} />}
          aria-label="Search ideas"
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
      </div>

      {fieldsError && <Alert variant="danger">{fieldsError}</Alert>}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : items.length === 0 ? (
        <EmptyState title="No ideas found" description="Try another search or remove the field filter." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} to={`/ideas/${item.id}`} className="group">
              <Card hover className="h-full">
                <CardBody>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-brand-600 dark:text-brand-400">{item.field?.name || 'Community idea'}</span>
                    <span className="inline-flex items-center gap-1 text-gray-500 dark:text-gray-400">
                      <Heart size={13} /> {item.likesCount}
                    </span>
                  </div>
                  <h2 className="mt-3 text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                    {item.title}
                  </h2>
                  <p className="mt-2 max-h-24 overflow-hidden text-sm leading-relaxed text-gray-600 dark:text-gray-400">{item.description}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span>{item.author.fullName}</span>
                    <span>{formatDate(item.createdAt)}</span>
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
