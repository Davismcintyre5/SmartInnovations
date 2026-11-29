import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, Trash2, Star } from 'lucide-react';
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
  const [uploading, setUploading] = useState(false);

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
    try {
      const updated = await innovationsApi.updateInnovationStatus(item.id, {
        status: newStatus,
        reason: statusReason || undefined,
      });
      setItem(updated);
      toast.success('Status updated');
      setStatusModal(false);
      setStatusReason('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate('/admin/innovations')}><ArrowLeft size={16} /> Back</Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleFeatured} aria-label="Toggle featured">
            <Star size={16} className={item.featured ? 'fill-amber-400 text-amber-400' : 'text-gray-400'} />
          </Button>
          <StatusBadge status={item.status} />
          <Button onClick={() => setStatusModal(true)} variant="outline" size="sm">Change status</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardBody className="space-y-3">
              <FormField label="Title" required>
                <Input value={item.title} onChange={(e) => setItem({ ...item, title: e.target.value })} maxLength={120} />
              </FormField>
              <FormField label="One-liner" required>
                <Input value={item.oneLiner} onChange={(e) => setItem({ ...item, oneLiner: e.target.value })} maxLength={160} />
              </FormField>
              <FormField label="Stage">
                <Select
                  value={item.stage}
                  onChange={(e) => setItem({ ...item, stage: e.target.value as InnovationStage })}
                  options={INNOVATION_STAGES.map((s) => ({ value: s, label: STAGE_LABELS[s] }))}
                />
              </FormField>
              <FormField label="Problem">
                <Textarea rows={4} value={item.problem} onChange={(e) => setItem({ ...item, problem: e.target.value })} maxLength={2000} />
              </FormField>
              <FormField label="Solution">
                <Textarea rows={4} value={item.solution} onChange={(e) => setItem({ ...item, solution: e.target.value })} maxLength={2000} />
              </FormField>
              <Button loading={saving} onClick={handleSave}>Save changes</Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Images ({item.images.length}/6)</CardTitle>
                <label className="cursor-pointer text-sm text-brand-500 hover:underline flex items-center gap-1">
                  <Upload size={14} /> Upload
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(e.target.files)} disabled={uploading || item.images.length >= 6} />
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
                      <button onClick={() => handleRemoveImage(img.publicId)} className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100">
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

      <Modal open={statusModal} onClose={() => setStatusModal(false)}>
        <ModalHeader title="Change status" onClose={() => setStatusModal(false)} />
        <ModalBody className="space-y-3">
          <FormField label="Status">
            <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value as InnovationStatus)} options={INNOVATION_STATUSES.map((s) => ({ value: s, label: INNOVATION_STATUS_LABELS[s] }))} />
          </FormField>
          {newStatus === 'rejected' && (
            <FormField label="Reason" required>
              <Textarea rows={3} value={statusReason} onChange={(e) => setStatusReason(e.target.value)} maxLength={500} showCount />
            </FormField>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setStatusModal(false)}>Cancel</Button>
          <Button onClick={handleStatus} disabled={newStatus === 'rejected' && !statusReason.trim()}>Update</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}