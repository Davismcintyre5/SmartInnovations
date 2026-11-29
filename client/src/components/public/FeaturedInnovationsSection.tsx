import { useEffect, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { listInnovations } from '@/api/public/innovations';
import type { Innovation } from '@/types';

export function FeaturedInnovationsSection() {
  const [items, setItems] = useState<Innovation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listInnovations({ featured: true, limit: 3 })
      .then((result) => {
        if (!result || !Array.isArray(result.items)) throw new Error('Unexpected innovations response');
        if (active) setItems(result.items);
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load innovations'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section className="container py-16 sm:py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">Made to make a difference</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">Featured innovations</h2>
          <p className="mt-2 max-w-2xl text-gray-600 dark:text-gray-400">Explore selected projects from our community.</p>
        </div>
        <Link to="/innovations" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
          Browse all <ArrowRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : items.length === 0 ? (
        <EmptyState title="Featured projects are coming soon" description="Published innovations will appear here." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} to={`/innovations/${item.id}`} className="group">
              <Card hover className="h-full overflow-hidden">
                {item.images[0]?.url ? (
                  <img src={item.images[0].url} alt="" className="h-48 w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-48 items-center justify-center bg-brand-50 text-brand-500 dark:bg-brand-950/40">
                    <Lightbulb size={40} />
                  </div>
                )}
                <CardBody>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium uppercase tracking-wide text-brand-600 dark:text-brand-400">
                      {item.field?.name || item.stage}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{item.views} views</span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{item.oneLiner}</p>
                  <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
                    By {item.owner.fullName}
                  </p>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
