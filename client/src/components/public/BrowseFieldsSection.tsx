import { useEffect, useState } from 'react';
import { ArrowRight, Shapes } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { listFields } from '@/api/public/fields';
import type { Field } from '@/types';

export function BrowseFieldsSection() {
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listFields()
      .then((result) => {
        if (!Array.isArray(result)) throw new Error('Unexpected fields response');
        if (active) setFields(result);
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load fields'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <section className="bg-gray-100 py-16 dark:bg-gray-900/60 sm:py-20">
      <div className="container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-600 dark:text-brand-400">Explore ideas by focus</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-900 dark:text-gray-100">Browse fields</h2>
          </div>
          <Link to="/innovations" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
            View innovations <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : fields.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
            Fields will appear here as they are added.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {fields.map((field) => (
              <Link
                key={field.id}
                to={`/innovations?field=${encodeURIComponent(field.id)}`}
                className="group flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4 transition-colors hover:border-brand-400 dark:border-gray-800 dark:bg-gray-950"
              >
                <span className="rounded-md bg-brand-50 p-2 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                  <Shapes size={18} />
                </span>
                <span>
                  <span className="block font-semibold text-gray-900 group-hover:text-brand-600 dark:text-gray-100 dark:group-hover:text-brand-400">
                    {field.name}
                  </span>
                  {field.description && (
                    <span className="mt-1 block text-sm text-gray-500 dark:text-gray-400">{field.description}</span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
