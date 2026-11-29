import { useCallback, useEffect, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { listComments } from '@/api/public/comments';
import { formatDateTime } from '@/utils/formatDate';
import type { Comment, CommentTargetType, PaginationMeta } from '@/types';

interface PublicCommentsProps {
  targetType: CommentTargetType;
  targetId: string;
}

export function PublicComments({ targetType, targetId }: PublicCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listComments({ targetType, targetId, page, limit: 10 });
      if (!result || !Array.isArray(result.items)) throw new Error('Unexpected comments response');
      setComments(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load comments');
    } finally {
      setLoading(false);
    }
  }, [page, targetId, targetType]);

  useEffect(() => { void load(); }, [load]);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Discussion</h2>
        {meta && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{meta.total} comments</p>}
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Spinner /></div>
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : comments.length === 0 ? (
        <EmptyState title="No comments yet" description="There is no discussion on this post yet." />
      ) : (
        <Card>
          <ul className="divide-y divide-gray-200 dark:divide-gray-800">
            {comments.map((comment) => (
              <li key={comment.id} className="flex items-start gap-3 p-4">
                <Avatar src={comment.author.avatarUrl} name={comment.author.fullName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="font-medium text-gray-900 dark:text-gray-100">{comment.author.fullName}</p>
                    <time className="text-xs text-gray-500 dark:text-gray-400" dateTime={comment.createdAt}>
                      {formatDateTime(comment.createdAt)}
                    </time>
                  </div>
                  {comment.author.profession && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">{comment.author.profession}</p>
                  )}
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                    {comment.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}
    </section>
  );
}
