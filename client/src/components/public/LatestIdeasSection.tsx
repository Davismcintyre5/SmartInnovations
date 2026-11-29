import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { listIdeas } from '@/api/public/ideas';
import type { Idea } from '@/types';

export function LatestIdeasSection() {
  const [items, setItems] = useState<Idea[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listIdeas({ limit: 3 })
      .then((result) => {
        if (!result || !Array.isArray(result.items)) throw new Error('Unexpected ideas response');
        if (active) setItems(result.items);
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load ideas'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section className="container py-16 sm:py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">The next big thing starts somewhere</p>
          <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">Fresh ideas</h2>
        </div>
        <Link to="/ideas" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
          Browse all ideas <ArrowRight size={16} />
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : items.length === 0 ? (
        <EmptyState title="Ideas are coming soon" description="Community ideas will appear here once published." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} to={`/ideas/${item.id}`} className="group">
              <Card hover className="h-full">
                <CardBody>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">
                      <Sparkles size={14} /> {item.field?.name || 'Community idea'}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{item.likesCount} likes</span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                    {item.title}
                  </h3>
                  <p className="mt-2 overflow-hidden text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                    {item.description}
                  </p>
                  <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">By {item.author.fullName}</p>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
