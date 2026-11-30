import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/hooks/useToast';
import { useDebounce } from '@/hooks/useDebounce';
import * as fieldsApi from '@/api/public/fields';
import * as ideasApi from '@/api/innovator/ideas';
import { IDEA_STATUSES } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import type { Field, Idea, IdeaPayload, PaginationMeta } from '@/types';

const EMPTY: IdeaPayload = { title: '', description: '', field: '', tags: [] };

export default function IdeasPage() {
  const toast = useToast();
  const [items, setItems] = useState<Idea[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Idea | null>(null);
  const [form, setForm] = useState<IdeaPayload>(EMPTY);
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fieldsApi.listFields()
      .then((result) => setFields(result.filter((field) => field.isActive)))
      .catch((e) => toast.error(e instanceof Error ? e.message : 'Failed to load fields'));
  }, [toast]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ideasApi.listMine({ page, limit: 12, status: status || undefined });
      setItems(result.items);
      setMeta(result.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load ideas');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { void load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setTags('');
    setModalOpen(true);
  };

  const openEdit = (idea: Idea) => {
    setEditing(idea);
    setForm({
      title: idea.title,
      description: idea.description,
      field: idea.field?.id ?? '',
      tags: idea.tags,
    });
    setTags(idea.tags.join(', '));
    setModalOpen(true);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.field) {
      toast.error('Title, field, and description are required');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
    };
    try {
      if (editing) await ideasApi.update(editing.id, payload);
      else await ideasApi.create(payload);
      toast.success(editing ? 'Idea updated' : 'Idea submitted for review');
      setModalOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save idea');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (idea: Idea) => {
    if (!window.confirm(`Delete "${idea.title}"?`)) return;
    setDeleting(idea.id);
    try {
      await ideasApi.remove(idea.id);
      toast.success('Idea deleted');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete idea');
    } finally {
      setDeleting(null);
    }
  };

  const visibleItems = debouncedSearch
    ? items.filter((idea) => `${idea.title} ${idea.description}`.toLowerCase().includes(debouncedSearch.toLowerCase()))
    : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My ideas</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Share concepts and track their review status.</p>
        </div>
        <Button onClick={openCreate}><Plus size={16} /> New idea</Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search ideas" leftIcon={<Search size={16} />} className="w-full sm:w-72" />
        <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} options={[{ value: '', label: 'All statuses' }, ...IDEA_STATUSES.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))]} className="w-full sm:w-44" />
        <Button variant="ghost" size="icon" onClick={() => void load()} aria-label="Refresh ideas"><RefreshCw size={16} /></Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : visibleItems.length === 0 ? (
        <EmptyState title="No ideas found" description="Create an idea or adjust your filters." action={<Button onClick={openCreate}><Plus size={16} /> Create idea</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleItems.map((idea) => (
            <Card key={idea.id}>
              <CardBody>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-brand-600 dark:text-brand-400">{idea.field?.name || 'Community idea'}</p>
                    <h2 className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">{idea.title}</h2>
                  </div>
                  <Badge variant={idea.status === 'published' ? 'success' : idea.status === 'rejected' ? 'danger' : idea.status === 'inactive' ? 'default' : 'warning'}>{idea.status}</Badge>
                </div>
                <p className="mt-3 line-clamp-3 text-sm text-gray-600 dark:text-gray-400">{idea.description}</p>
                {idea.rejectionReason && <p className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">{idea.rejectionReason}</p>}
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(idea.createdAt)}</span>
                  <div className="flex gap-2">
                    {idea.status !== 'published' && idea.status !== 'inactive' && <Button size="sm" variant="outline" onClick={() => openEdit(idea)}>Edit</Button>}
                    {idea.status === 'pending' && <Button size="sm" variant="ghost" loading={deleting === idea.id} onClick={() => void remove(idea)}><Trash2 size={15} /></Button>}
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
      {meta && meta.totalPages > 1 && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="lg">
        <form onSubmit={save}>
          <ModalHeader title={editing ? 'Edit idea' : 'Create idea'} onClose={() => setModalOpen(false)} />
          <ModalBody className="space-y-4">
            <FormField label="Title" required><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={160} /></FormField>
            <FormField label="Field" required>
              <Select value={form.field} onChange={(event) => setForm({ ...form, field: event.target.value })} placeholder="Select a field" options={fields.map((field) => ({ value: field.id, label: field.name }))} />
            </FormField>
            <FormField label="Description" required><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={7} /></FormField>
            <FormField label="Tags" hint="Separate tags with commas"><Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="education, mobile, water" /></FormField>
          </ModalBody>
          <ModalFooter><Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Submit idea'}</Button></ModalFooter>
        </form>
      </Modal>
    </div>
  );
}
