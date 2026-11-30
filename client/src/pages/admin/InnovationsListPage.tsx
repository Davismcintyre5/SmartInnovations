import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, RefreshCw, Search, Star, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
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
import * as innovationsApi from '@/api/admin/innovations';
import { INNOVATION_STATUSES, INNOVATION_STATUS_LABELS } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatNumber';
import type { Innovation, InnovationStatus, PaginationMeta } from '@/types';

export default function InnovationsListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useQueryState('status');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Innovation[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Innovation | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Innovation | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await innovationsApi.listInnovations({
        page,
        limit: 20,
        status: (status as InnovationStatus) || undefined,
        q: debouncedQ || undefined,
      });
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load innovations');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedQ]);

  useEffect(() => { void load(); }, [load]);

  const setInnovationStatus = async (innovation: Innovation, nextStatus: InnovationStatus, reason?: string) => {
    setActingId(innovation.id);
    try {
      await innovationsApi.updateInnovationStatus(innovation.id, { status: nextStatus, reason });
      toast.success(nextStatus === 'published'
        ? 'Innovation published'
        : nextStatus === 'inactive' ? 'Innovation hidden' : 'Innovation status updated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update innovation status');
    } finally {
      setActingId(null);
    }
  };

  const approveRevision = async (innovation: Innovation) => {
    setActingId(innovation.id);
    try {
      const result = await innovationsApi.resolveInnovationRevision(innovation.id, { decision: 'approve' });
      if (result.mediaCleanupFailures > 0) {
        toast.error(`Update approved, but ${result.mediaCleanupFailures} old image(s) could not be removed`);
      } else {
        toast.success('Innovation update approved');
      }
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to approve innovation update');
    } finally {
      setActingId(null);
    }
  };

  const toggleFeatured = async (innovation: Innovation) => {
    setActingId(innovation.id);
    try {
      await innovationsApi.setFeatured(innovation.id, !innovation.featured);
      toast.success(innovation.featured ? 'Innovation removed from featured' : 'Innovation featured');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update featured status');
    } finally {
      setActingId(null);
    }
  };

  const rejectInnovation = async () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    setStatusBusy(true);
    try {
      if (rejectTarget.pendingRevision?.status === 'pending') {
        await innovationsApi.resolveInnovationRevision(rejectTarget.id, {
          decision: 'reject',
          reason: rejectReason.trim(),
        });
        toast.success('Innovation update rejected');
      } else {
        await innovationsApi.updateInnovationStatus(rejectTarget.id, {
          status: 'rejected',
          reason: rejectReason.trim(),
        });
        toast.success('Innovation rejected');
      }
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to reject innovation');
    } finally {
      setStatusBusy(false);
    }
  };

  const deleteInnovation = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const result = await innovationsApi.deleteInnovation(deleteTarget.id);
      setDeleteTarget(null);
      if (result.mediaCleanupFailures > 0) {
        toast.error(`Innovation deleted, but ${result.mediaCleanupFailures} uploaded image(s) could not be removed`);
      } else {
        toast.success('Innovation permanently deleted');
      }
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete innovation');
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
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Innovations</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search titles"
            leftIcon={<Search size={16} />}
            value={q}
            onChange={(event) => { setQ(event.target.value); setPage(1); }}
            className="w-64"
          />
          <Select
            value={status || ''}
            onChange={(event) => { setStatus((event.target.value as InnovationStatus) || null); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              ...INNOVATION_STATUSES.map((value) => ({ value, label: INNOVATION_STATUS_LABELS[value] })),
            ]}
            className="w-40"
          />
          <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh innovations">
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
            <EmptyState title="No innovations" description="Try adjusting filters" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">Innovation</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((innovation) => (
                    <tr key={innovation.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/innovations/${innovation.id}`)}
                          className="text-left"
                        >
                          <p className="font-medium text-gray-900 dark:text-gray-100">{innovation.title}</p>
                          <p className="max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">{innovation.oneLiner}</p>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar src={innovation.owner.avatarUrl} name={innovation.owner.fullName} size="xs" />
                          <span className="text-gray-700 dark:text-gray-300">{innovation.owner.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusBadge status={innovation.status} />
                          {innovation.pendingRevision && (
                            <Badge variant={innovation.pendingRevision.status === 'rejected' ? 'danger' : 'warning'}>
                              Update {innovation.pendingRevision.status}
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1"><Eye size={14} />{formatNumber(innovation.views)}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(innovation.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/innovations/${innovation.id}`)}
                          >
                            View
                          </Button>
                          {(innovation.status === 'pending' || innovation.pendingRevision?.status === 'pending') && (
                            <>
                              <Button
                                size="sm"
                                loading={actingId === innovation.id}
                                disabled={actingId !== null && actingId !== innovation.id}
                                onClick={() => innovation.pendingRevision?.status === 'pending'
                                  ? void approveRevision(innovation)
                                  : void setInnovationStatus(innovation, 'published')}
                              >
                                {innovation.pendingRevision?.status === 'pending' ? 'Approve update' : 'Publish'}
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={statusBusy || actingId !== null}
                                onClick={() => setRejectTarget(innovation)}
                              >
                                Reject
                              </Button>
                            </>
                          )}
                          {innovation.status === 'published' && !innovation.pendingRevision && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                loading={actingId === innovation.id}
                                disabled={actingId !== null && actingId !== innovation.id}
                                onClick={() => void toggleFeatured(innovation)}
                                aria-label={innovation.featured ? 'Remove featured status' : 'Feature innovation'}
                                title={innovation.featured ? 'Unfeature' : 'Feature'}
                              >
                                <Star size={16} className={innovation.featured ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={actingId !== null}
                                onClick={() => void setInnovationStatus(innovation, 'inactive')}
                              >
                                <EyeOff size={14} /> Hide
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={deleting || actingId !== null || statusBusy}
                            onClick={() => setDeleteTarget(innovation)}
                            aria-label={`Delete ${innovation.title}`}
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
        <ModalHeader
          title={rejectTarget?.pendingRevision?.status === 'pending' ? 'Reject innovation update' : 'Reject innovation'}
          onClose={closeReject}
        />
        <ModalBody>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Give the innovator a clear reason. {rejectTarget?.pendingRevision?.status === 'pending'
              ? 'Their existing published version will remain live.'
              : 'They will receive this with the status update.'}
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
          <Button variant="danger" loading={statusBusy} onClick={() => void rejectInnovation()} disabled={!rejectReason.trim()}>
            {rejectTarget?.pendingRevision?.status === 'pending' ? 'Reject update' : 'Reject innovation'}
          </Button>
        </ModalFooter>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => { if (!deleting) setDeleteTarget(null); }} disableClose={deleting}>
        <ModalHeader
          title="Permanently delete innovation?"
          onClose={() => { if (!deleting) setDeleteTarget(null); }}
        />
        <ModalBody>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This permanently deletes “{deleteTarget?.title}”, its comments, collaboration requests, and uploaded images.
            Existing conversations will be kept without the innovation link. This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => void deleteInnovation()}>
            Delete permanently
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
