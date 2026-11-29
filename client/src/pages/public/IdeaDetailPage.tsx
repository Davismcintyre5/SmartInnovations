import { useEffect, useState } from 'react';
import { ArrowLeft, Heart } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { PublicComments } from '@/components/public/PublicComments';
import { getIdea } from '@/api/public/ideas';
import { formatDate } from '@/utils/formatDate';
import type { Idea } from '@/types';

export default function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Idea | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Idea not found');
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    getIdea(id)
      .then((result) => {
        if (!result || !result.id) throw new Error('Idea not found');
        if (active) setItem(result);
      })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : 'Failed to load idea'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;
  if (error || !item) {
    return (
      <div className="container space-y-4 py-10">
        <Alert variant="danger">{error || 'Idea not found'}</Alert>
        <Link to="/ideas"><Button variant="outline"><ArrowLeft size={16} /> Back to ideas</Button></Link>
      </div>
    );
  }

  return (
    <article className="container space-y-8 py-10 sm:py-14">
      <Link to="/ideas" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400">
        <ArrowLeft size={16} /> All ideas
      </Link>

      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {item.field && <Badge variant="info">{item.field.name}</Badge>}
          {item.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 sm:text-5xl">{item.title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Card>
            <CardBody className="flex items-center gap-3">
              <Avatar src={item.author.avatarUrl} name={item.author.fullName} size="md" />
              <div>
                <p className="font-medium text-gray-900 dark:text-gray-100">{item.author.fullName}</p>
                {item.author.profession && <p className="text-sm text-gray-500 dark:text-gray-400">{item.author.profession}</p>}
              </div>
            </CardBody>
          </Card>
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <Heart size={16} /> {item.likesCount} likes
            <span aria-hidden="true">·</span>
            <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900 sm:p-8">
          <p className="whitespace-pre-wrap text-base leading-8 text-gray-700 dark:text-gray-300">{item.description}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/register"><Button>Create an account to share an idea</Button></Link>
          <Link to="/innovations"><Button variant="outline">Explore innovations</Button></Link>
        </div>
      </div>

      <div className="mx-auto max-w-4xl">
        <PublicComments targetType="idea" targetId={item.id} />
      </div>
    </article>
  );
}
