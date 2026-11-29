import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ChevronUp, ChevronDown, RefreshCw } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/hooks/useToast';
import * as fieldsApi from '@/api/admin/fields';
import type { Field } from '@/types';

export default function FieldsPage() {
  const toast = useToast();
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editField, setEditField] = useState<Field | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setFields(await fieldsApi.listFields());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await fieldsApi.createField({ name: name.trim(), description: description.trim() });
      toast.success('Field created');
      setNewOpen(false);
      setName('');
      setDescription('');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!editField) return;
    setSaving(true);
    try {
      await fieldsApi.updateField(editField.id, { name: editField.name, description: editField.description });
      toast.success('Field updated');
      setEditField(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (f: Field) => {
    if (!confirm(`Deactivate "${f.name}"?`)) return;
    try {
      await fieldsApi.deleteField(f.id);
      toast.success('Field deactivated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleReactivate = async (f: Field) => {
    try {
      await fieldsApi.reactivateField(f.id);
      toast.success('Field reactivated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= fields.length) return;
    const next = [...fields];
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    setFields(next);
    try {
      await fieldsApi.reorderFields(next.map((f) => f.id));
    } catch {
      await load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Fields</h1>
        <Button onClick={() => setNewOpen(true)}><Plus size={16} /> Add field</Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? <div className="flex justify-center py-12"><Spinner /></div> : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {fields.map((f, idx) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex flex-col">
                    <button onClick={() => move(idx, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30"><ChevronUp size={14} /></button>
                    <button onClick={() => move(idx, 1)} disabled={idx === fields.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30"><ChevronDown size={14} /></button>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">{f.name}</span>
                      {!f.isActive && <Badge variant="danger">Inactive</Badge>}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{f.slug}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditField(f)} aria-label="Edit"><Pencil size={14} /></Button>
                    {f.isActive ? (
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(f)} aria-label="Deactivate"><Trash2 size={14} className="text-red-500" /></Button>
                    ) : (
                      <Button variant="ghost" size="icon" onClick={() => handleReactivate(f)} aria-label="Reactivate"><RefreshCw size={14} className="text-emerald-500" /></Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Modal open={newOpen} onClose={() => setNewOpen(false)}>
        <ModalHeader title="New field" onClose={() => setNewOpen(false)} />
        <ModalBody className="space-y-3">
          <FormField label="Name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Electrical Engineering" />
          </FormField>
          <FormField label="Description">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate} loading={saving} disabled={!name.trim()}>Create</Button>
        </ModalFooter>
      </Modal>

      <Modal open={!!editField} onClose={() => setEditField(null)}>
        <ModalHeader title="Edit field" onClose={() => setEditField(null)} />
        <ModalBody className="space-y-3">
          <FormField label="Name" required>
            <Input value={editField?.name ?? ''} onChange={(e) => editField && setEditField({ ...editField, name: e.target.value })} />
          </FormField>
          <FormField label="Description">
            <Input value={editField?.description ?? ''} onChange={(e) => editField && setEditField({ ...editField, description: e.target.value })} />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setEditField(null)}>Cancel</Button>
          <Button onClick={handleUpdate} loading={saving}>Save</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}