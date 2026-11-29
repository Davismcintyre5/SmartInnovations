import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Eye, Lightbulb, UsersRound } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { PublicComments } from '@/components/public/PublicComments';
import { getInnovation } from '@/api/public/innovations';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatNumber';
import { STAGE_LABELS } from '@/utils/constants';
import type { Innovation } from '@/types';

function getExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function InnovationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Innovation | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Innovation not found');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    getInnovation(id)
      .then((result) => {
        if (!result || !result.id) throw new Error('Innovation not found');
        if (active) {
          setItem(result);
          setSelectedImage(0);
        }
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load innovation'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (error || !item) {
    return (
      <div className="container space-y-4 py-10">
        <Alert variant="danger">{error || 'Innovation not found'}</Alert>
        <Link to="/innovations"><Button variant="outline"><ArrowLeft size={16} /> Back to innovations</Button></Link>
      </div>
    );
  }

  const currentImage = item.images[selectedImage];
  const videoUrl = item.videoUrl ? getExternalUrl(item.videoUrl) : null;

  return (
    <article className="container space-y-8 py-10 sm:py-14">
      <Link to="/innovations" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400">
        <ArrowLeft size={16} /> All innovations
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-5">
          <div className="overflow-hidden rounded-xl bg-gray-100 dark:bg-gray-900">
            {currentImage ? (
              <img src={currentImage.url} alt={item.title} className="max-h-[34rem] min-h-64 w-full object-cover" />
            ) : (
              <div className="flex min-h-64 items-center justify-center text-brand-500">
                <Lightbulb size={56} />
              </div>
            )}
          </div>
          {item.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {item.images.map((image, index) => (
                <button
                  key={image.publicId}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  aria-label={`Show image ${index + 1}`}
                  aria-pressed={selectedImage === index}
                  className={`shrink-0 overflow-hidden rounded-md border-2 ${selectedImage === index ? 'border-brand-500' : 'border-transparent'}`}
                >
                  <img src={image.url} alt="" className="h-16 w-20 object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant="info">{STAGE_LABELS[item.stage]}</Badge>
            {item.field && <Badge variant="outline">{item.field.name}</Badge>}
            <Badge variant="outline"><Eye size={12} className="mr-1" />{formatNumber(item.views)} views</Badge>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-4xl">{item.title}</h1>
            <p className="mt-3 text-lg leading-relaxed text-gray-600 dark:text-gray-300">{item.oneLiner}</p>
          </div>
          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
            </div>
          )}
          <Card>
            <CardBody className="flex items-center gap-3">
              <Avatar src={item.owner.avatarUrl} name={item.owner.fullName} size="md" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900 dark:text-gray-100">{item.owner.fullName}</p>
                {item.owner.profession && <p className="text-sm text-gray-500 dark:text-gray-400">{item.owner.profession}</p>}
                {item.owner.location && <p className="text-xs text-gray-500 dark:text-gray-400">{item.owner.location}</p>}
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(item.publishedAt || item.createdAt)}</span>
            </CardBody>
          </Card>
          <Link to="/login">
            <Button fullWidth variant="outline"><UsersRound size={16} /> Sign in to connect</Button>
          </Link>
          {videoUrl && (
            <a href={videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
              View project video <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(16rem,0.7fr)]">
        <div className="space-y-6">
          {item.problem && (
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">The problem</h2>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">{item.problem}</p>
            </section>
          )}
          {item.solution && (
            <section>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">The solution</h2>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-gray-300">{item.solution}</p>
            </section>
          )}
        </div>
        {item.collaborationNeeds.length > 0 && (
          <Card>
            <CardBody>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Looking for</h2>
              <ul className="mt-3 space-y-2">
                {item.collaborationNeeds.map((need) => (
                  <li key={need} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <UsersRound size={15} className="mt-0.5 shrink-0 text-brand-500" /> {need}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        )}
      </div>

      <PublicComments targetType="innovation" targetId={item.id} />
    </article>
  );
}
