import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EyeOff, Heart, RefreshCw, Search, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { useQueryState } from '@/hooks/useQueryState';
import * as ideasApi from '@/api/admin/ideas';
import { IDEA_STATUSES, IDEA_STATUS_LABELS } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import type { Idea, IdeaStatus, PaginationMeta } from '@/types';

export default function IdeasListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useQueryState('status');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Idea[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Idea | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Idea | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ideasApi.listIdeas({
        page,
        limit: 20,
        status: (status as IdeaStatus) || undefined,
        q: debouncedQ || undefined,
      });
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load ideas');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedQ]);

  useEffect(() => { void load(); }, [load]);

  const setIdeaStatus = async (idea: Idea, nextStatus: IdeaStatus, reason?: string) => {
    setActingId(idea.id);
    try {
      await ideasApi.updateIdeaStatus(idea.id, { status: nextStatus, reason });
      toast.success(nextStatus === 'published'
        ? 'Idea published'
        : nextStatus === 'inactive' ? 'Idea hidden' : 'Idea status updated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update idea status');
    } finally {
      setActingId(null);
    }
  };

  const rejectIdea = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    setStatusBusy(true);
    try {
      await ideasApi.updateIdeaStatus(rejectTarget.id, {
        status: 'rejected',
        reason: rejectReason.trim(),
      });
      toast.success('Idea rejected');
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to reject idea');
    } finally {
      setStatusBusy(false);
    }
  };

  const deleteIdea = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await ideasApi.deleteIdea(deleteTarget.id);
      setDeleteTarget(null);
      toast.success('Idea permanently deleted');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete idea');
    } finally {
      setDeleting(false);
    }
  };

  const closeReject = () => {
    if (statusBusy) return;
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Ideas</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search ideas"
            leftIcon={<Search size={16} />}
            value={q}
            onChange={(event) => { setQ(event.target.value); setPage(1); }}
            className="w-64"
          />
          <Select
            value={status || ''}
            onChange={(event) => { setStatus((event.target.value as IdeaStatus) || null); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              ...IDEA_STATUSES.map((value) => ({ value, label: IDEA_STATUS_LABELS[value] })),
            ]}
            className="w-40"
          />
          <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh ideas">
            <RefreshCw size={16} />
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : items.length === 0 ? (
            <EmptyState title="No ideas" description="Try adjusting filters" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">Idea</th>
                    <th className="px-4 py-3">Author</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Likes</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((idea) => (
                    <tr key={idea.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/ideas/${idea.id}`)}
                          className="text-left font-medium text-gray-900 dark:text-gray-100"
                        >
                          {idea.title}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{idea.author.fullName}</td>
                      <td className="px-4 py-3"><StatusBadge status={idea.status} /></td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1"><Heart size={14} />{idea.likesCount}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(idea.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/ideas/${idea.id}`)}
                          >
                            View
                          </Button>
                          {idea.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                loading={actingId === idea.id}
                                disabled={actingId !== null && actingId !== idea.id}
                                onClick={() => void setIdeaStatus(idea, 'published')}
                              >
                                Publish
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={statusBusy || actingId !== null}
                                onClick={() => setRejectTarget(idea)}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {idea.status === 'published' && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={actingId !== null}
                              onClick={() => void setIdeaStatus(idea, 'inactive')}
                            >
                              <EyeOff size={14} /> Hide
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={deleting || actingId !== null || statusBusy}
                            onClick={() => setDeleteTarget(idea)}
                            aria-label={`Delete ${idea.title}`}
                            title="Delete permanently"
                          >
                            <Trash2 size={16} className="text-red-600 dark:text-red-400" />
                          </Button>
                        </div>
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

      <Modal open={!!rejectTarget} onClose={closeReject} disableClose={statusBusy}>
        <ModalHeader title="Reject idea" onClose={closeReject} />
        <ModalBody>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Give the author a clear reason. They will receive this with the status update.
          </p>
          <Textarea
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            rows={4}
            maxLength={500}
            showCount
            placeholder="Explain what needs to change..."
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={closeReject} disabled={statusBusy}>Cancel</Button>
          <Button variant="danger" loading={statusBusy} onClick={() => void rejectIdea()} disabled={!rejectReason.trim()}>
            Reject idea
          </Button>
        </ModalFooter>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => { if (!deleting) setDeleteTarget(null); }} disableClose={deleting}>
        <ModalHeader
          title="Permanently delete idea?"
          onClose={() => { if (!deleting) setDeleteTarget(null); }}
        />
        <ModalBody>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This permanently deletes “{deleteTarget?.title}” and its comments. This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => void deleteIdea()}>
            Delete permanently
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
