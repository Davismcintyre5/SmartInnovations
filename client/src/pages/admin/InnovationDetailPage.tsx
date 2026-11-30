import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Trash2, Star } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/ui/FormField';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { useToast } from '@/hooks/useToast';
import { INNOVATION_STAGES, INNOVATION_STATUSES, INNOVATION_STATUS_LABELS, STAGE_LABELS } from '@/utils/constants';
import * as innovationsApi from '@/api/admin/innovations';
import type { Innovation, InnovationStatus, InnovationStage } from '@/types';

export default function InnovationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [item, setItem] = useState<Innovation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState<InnovationStatus>('published');
  const [statusReason, setStatusReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [revisionRejectModal, setRevisionRejectModal] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');
  const [revisionBusy, setRevisionBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await innovationsApi.getInnovation(id);
      setItem(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleSave = async () => {
    if (!item) return;
    setSaving(true);
    try {
      const updated = await innovationsApi.updateInnovation(item.id, {
        title: item.title, oneLiner: item.oneLiner,
        problem: item.problem, solution: item.solution,
        stage: item.stage, tags: item.tags,
        collaborationNeeds: item.collaborationNeeds,
      });
      setItem(updated);
      toast.success('Saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async () => {
    if (!item) return;
    if (newStatus === 'rejected' && !statusReason.trim()) {
      toast.error('A rejection reason is required');
      return;
    }
    setStatusBusy(true);
    try {
      const updated = await innovationsApi.updateInnovationStatus(item.id, {
        status: newStatus,
        reason: statusReason || undefined,
      });
      setItem({ ...updated, field: item.field });
      toast.success(newStatus === 'published' ? 'Innovation published' : 'Status updated');
      setStatusModal(false);
      setStatusReason('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setStatusBusy(false);
    }
  };

  const handleRevisionDecision = async (decision: 'approve' | 'reject') => {
    if (!item) return;
    if (decision === 'reject' && !revisionReason.trim()) {
      toast.error('A rejection reason is required');
      return;
    }
    setRevisionBusy(true);
    try {
      const result = await innovationsApi.resolveInnovationRevision(item.id, {
        decision,
        reason: decision === 'reject' ? revisionReason.trim() : undefined,
      });
      setItem(result.innovation);
      setRevisionRejectModal(false);
      setRevisionReason('');
      if (decision === 'approve' && result.mediaCleanupFailures > 0) {
        toast.error(`Update approved, but ${result.mediaCleanupFailures} old image(s) could not be removed`);
      } else {
        toast.success(decision === 'approve' ? 'Innovation update approved' : 'Innovation update rejected');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to review innovation update');
    } finally {
      setRevisionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setDeleting(true);
    try {
      const result = await innovationsApi.deleteInnovation(item.id);
      if (result.mediaCleanupFailures > 0) {
        toast.error(`Innovation deleted, but ${result.mediaCleanupFailures} uploaded image(s) could not be removed`);
      } else {
        toast.success('Innovation permanently deleted');
      }
      navigate('/admin/innovations');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete innovation');
      setDeleting(false);
    }
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || !item) return;
    setUploading(true);
    try {
      const updated = await innovationsApi.uploadImages(item.id, Array.from(files));
      setItem(updated);
      toast.success('Images uploaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (publicId: string) => {
    if (!item) return;
    try {
      const updated = await innovationsApi.removeImage(item.id, publicId);
      setItem(updated);
      toast.success('Image removed');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const toggleFeatured = async () => {
    if (!item) return;
    try {
      const updated = await innovationsApi.setFeatured(item.id, !item.featured);
      setItem(updated);
      toast.success(updated.featured ? 'Featured' : 'Unfeatured');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!item) return null;
  const revisionPending = item.pendingRevision?.status === 'pending';
  const revisionExists = Boolean(item.pendingRevision);
  const revision = item.pendingRevision;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/admin/innovations')}><ArrowLeft size={16} /> Back</Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleFeatured} aria-label="Toggle featured">
            <Star size={16} className={item.featured ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
          </Button>
          <StatusBadge status={item.status} />
          {revision && (
            <Badge variant={revision.status === 'rejected' ? 'danger' : 'warning'}>
              Update {revision.status}
            </Badge>
          )}
          {!revisionExists && (
            <Button
              onClick={() => {
                setNewStatus(item.status === 'draft' ? 'pending' : item.status);
                setStatusReason('');
                setStatusModal(true);
              }}
              variant="outline"
              size="sm"
            >
              Change status
            </Button>
          )}
          <Button variant="danger" size="sm" onClick={() => setDeleteModal(true)}>
            <Trash2 size={15} /> Delete
          </Button>
        </div>
      </div>

      {revision && !revisionPending && (
        <Alert variant={revision.status === 'rejected' ? 'warning' : 'info'} title={`Innovator update ${revision.status}`}>
          This revision has not been submitted for review. The published version remains unchanged.
        </Alert>
      )}

      {revisionPending && revision && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Submitted update</CardTitle>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  The approved version stays public until this update is approved.
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={revisionBusy}
                  onClick={() => {
                    setRevisionReason('');
                    setRevisionRejectModal(true);
                  }}
                >
                  Reject update
                </Button>
                <Button
                  loading={revisionBusy}
                  onClick={() => void handleRevisionDecision('approve')}
                >
                  Approve update
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="space-y-3">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Currently published</h3>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{item.oneLiner}</p>
                <p className="text-sm">Field: {item.field?.name ?? '—'} · Stage: {STAGE_LABELS[item.stage]}</p>
                {item.problem && <p className="whitespace-pre-wrap text-sm"><strong>Problem:</strong> {item.problem}</p>}
                {item.solution && <p className="whitespace-pre-wrap text-sm"><strong>Solution:</strong> {item.solution}</p>}
                {item.tags.length > 0 && <p className="text-sm"><strong>Tags:</strong> {item.tags.join(', ')}</p>}
                {item.collaborationNeeds.length > 0 && <p className="text-sm"><strong>Collaboration needs:</strong> {item.collaborationNeeds.join(', ')}</p>}
                {item.videoUrl && (
                  <a href={item.videoUrl} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline dark:text-brand-400">
                    View current video
                  </a>
                )}
                {item.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {item.images.map((image) => (
                      <img key={image.publicId} src={image.url} alt="" className="h-20 w-full rounded object-cover" />
                    ))}
                  </div>
                )}
              </section>
              <section className="space-y-3 rounded-md border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">Proposed update</h3>
                <p className="font-medium">{revision.title}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">{revision.oneLiner}</p>
                <p className="text-sm">Field: {revision.field?.name ?? '—'} · Stage: {STAGE_LABELS[revision.stage]}</p>
                {revision.problem && <p className="whitespace-pre-wrap text-sm"><strong>Problem:</strong> {revision.problem}</p>}
                {revision.solution && <p className="whitespace-pre-wrap text-sm"><strong>Solution:</strong> {revision.solution}</p>}
                {revision.tags.length > 0 && <p className="text-sm"><strong>Tags:</strong> {revision.tags.join(', ')}</p>}
                {revision.collaborationNeeds.length > 0 && <p className="text-sm"><strong>Collaboration needs:</strong> {revision.collaborationNeeds.join(', ')}</p>}
                {revision.videoUrl && (
                  <a href={revision.videoUrl} target="_blank" rel="noreferrer" className="text-sm text-brand-600 hover:underline dark:text-brand-400">
                    View proposed video
                  </a>
                )}
                {revision.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {revision.images.map((image) => (
                      <img key={image.publicId} src={image.url} alt="" className="h-20 w-full rounded object-cover" />
                    ))}
                  </div>
                )}
              </section>
            </div>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardBody className="space-y-3">
              <FormField label="Title" required>
                <Input value={item.title} disabled={revisionExists} onChange={(e) => setItem({ ...item, title: e.target.value })} maxLength={120} />
              </FormField>
              <FormField label="One-liner" required>
                <Input value={item.oneLiner} disabled={revisionExists} onChange={(e) => setItem({ ...item, oneLiner: e.target.value })} maxLength={160} />
              </FormField>
              <FormField label="Stage">
                <Select
                  value={item.stage}
                  disabled={revisionExists}
                  onChange={(e) => setItem({ ...item, stage: e.target.value as InnovationStage })}
                  options={INNOVATION_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
                />
              </FormField>
              <FormField label="Problem">
                <Textarea rows={4} value={item.problem} disabled={revisionExists} onChange={(e) => setItem({ ...item, problem: e.target.value })} maxLength={2000} />
              </FormField>
              <FormField label="Solution">
                <Textarea rows={4} value={item.solution} disabled={revisionExists} onChange={(e) => setItem({ ...item, solution: e.target.value })} maxLength={2000} />
              </FormField>
              <Button loading={saving} disabled={revisionExists} onClick={handleSave}>Save changes</Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Images ({item.images.length}/6)</CardTitle>
                <label className={`${revisionExists ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} flex items-center gap-1 text-sm text-brand-500 hover:underline`}>
                  <Upload size={14} /> Upload
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(e.target.files)} disabled={revisionExists || uploading || item.images.length >= 6} />
                </label>
              </div>
            </CardHeader>
            <CardBody>
              {item.images.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No images</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {item.images.map((img) => (
                    <div key={img.publicId} className="relative group">
                      <img src={img.url} alt="" className="h-24 w-full rounded object-cover" />
                      <button onClick={() => handleRemoveImage(img.publicId)} disabled={revisionExists} className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100 disabled:cursor-not-allowed">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Metadata</CardTitle></CardHeader>
            <CardBody className="text-sm space-y-2">
              <div className="flex justify-between"><span className="text-gray-500">Views</span><span>{item.views}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Status</span><StatusBadge status={item.status} /></div>
              <div className="flex justify-between"><span className="text-gray-500">Field</span><span>{item.field?.name ?? '—'}</span></div>
            </CardBody>
          </Card>
        </div>
      </div>

      <Modal open={statusModal} onClose={() => { if (!statusBusy) setStatusModal(false); }} disableClose={statusBusy}>
        <ModalHeader title="Change status" onClose={() => { if (!statusBusy) setStatusModal(false); }} />
        <ModalBody className="space-y-3">
          <FormField label="Status">
            <Select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as InnovationStatus)}
              options={INNOVATION_STATUSES
                .filter((status) => status !== 'draft')
                .map((status) => ({ value: status, label: INNOVATION_STATUS_LABELS[status] }))}
            />
          </FormField>
          {newStatus === 'rejected' && (
            <FormField label="Reason" required>
              <Textarea rows={3} value={statusReason} onChange={(e) => setStatusReason(e.target.value)} maxLength={500} showCount />
            </FormField>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setStatusModal(false)} disabled={statusBusy}>Cancel</Button>
          <Button onClick={() => void handleStatus()} loading={statusBusy} disabled={newStatus === 'rejected' && !statusReason.trim()}>
            {newStatus === 'published' ? 'Publish' : newStatus === 'rejected' ? 'Reject' : 'Update'}
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        open={revisionRejectModal}
        onClose={() => { if (!revisionBusy) setRevisionRejectModal(false); }}
        disableClose={revisionBusy}
      >
        <ModalHeader
          title="Reject innovation update"
          onClose={() => { if (!revisionBusy) setRevisionRejectModal(false); }}
        />
        <ModalBody>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
            Explain what needs to change. The currently published version will remain live.
          </p>
          <FormField label="Reason" required>
            <Textarea
              rows={4}
              value={revisionReason}
              onChange={(event) => setRevisionReason(event.target.value)}
              maxLength={500}
              showCount
            />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="ghost"
            onClick={() => setRevisionRejectModal(false)}
            disabled={revisionBusy}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={revisionBusy}
            disabled={!revisionReason.trim()}
            onClick={() => void handleRevisionDecision('reject')}
          >
            Reject update
          </Button>
        </ModalFooter>
      </Modal>

      <Modal open={deleteModal} onClose={() => { if (!deleting) setDeleteModal(false); }} disableClose={deleting}>
        <ModalHeader
          title="Permanently delete innovation?"
          onClose={() => { if (!deleting) setDeleteModal(false); }}
        />
        <ModalBody>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This permanently deletes “{item.title}”, its comments, collaboration requests, and uploaded images.
            Existing conversations will be kept without the innovation link. This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteModal(false)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => void handleDelete()}>Delete permanently</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}