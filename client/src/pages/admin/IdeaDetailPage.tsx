import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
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
import { IDEA_STATUSES, IDEA_STATUS_LABELS } from '@/utils/constants';
import * as ideasApi from '@/api/admin/ideas';
import type { Idea, IdeaStatus } from '@/types';

export default function IdeaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [item, setItem] = useState<Idea | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState<IdeaStatus>('published');
  const [statusReason, setStatusReason] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    ideasApi.getIdea(id).then(setItem).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    if (!item) return;
    setSaving(true);
    try {
      const updated = await ideasApi.updateIdea(item.id, { title: item.title, description: item.description, tags: item.tags });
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
      const updated = await ideasApi.updateIdeaStatus(item.id, { status: newStatus, reason: statusReason || undefined });
      setItem({ ...updated, field: item.field });
      toast.success(newStatus === 'published' ? 'Idea published' : 'Status updated');
      setStatusModal(false);
      setStatusReason('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setStatusBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setDeleting(true);
    try {
      await ideasApi.deleteIdea(item.id);
      toast.success('Idea permanently deleted');
      navigate('/admin/ideas');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete idea');
      setDeleting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (!item) return <Alert variant="danger">Idea not found</Alert>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/admin/ideas')}><ArrowLeft size={16} /> Back</Button>
        <div className="flex items-center gap-2">
          <StatusBadge status={item.status} />
          <Button
            onClick={() => { setNewStatus(item.status); setStatusReason(''); setStatusModal(true); }}
            variant="outline"
            size="sm"
          >
            Change status
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteModal(true)}>
            <Trash2 size={15} /> Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Idea details</CardTitle></CardHeader>
        <CardBody className="space-y-3">
          <FormField label="Title" required>
            <Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} maxLength={120} />
          </FormField>
          <FormField label="Description">
            <Textarea rows={6} value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} maxLength={2000} />
          </FormField>
          <Button loading={saving} onClick={handleSave}>Save</Button>
        </CardBody>
      </Card>

      <Modal open={statusModal} onClose={() => { if (!statusBusy) setStatusModal(false); }} disableClose={statusBusy}>
        <ModalHeader title="Change status" onClose={() => { if (!statusBusy) setStatusModal(false); }} />
        <ModalBody className="space-y-3">
          <FormField label="Status">
            <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value as IdeaStatus)} options={IDEA_STATUSES.map((s) => ({ value: s, label: IDEA_STATUS_LABELS[s] }))} />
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

      <Modal open={deleteModal} onClose={() => { if (!deleting) setDeleteModal(false); }} disableClose={deleting}>
        <ModalHeader
          title="Permanently delete idea?"
          onClose={() => { if (!deleting) setDeleteModal(false); }}
        />
        <ModalBody>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This permanently deletes “{item.title}” and its comments. This action cannot be undone.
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