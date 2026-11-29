import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { Switch } from '@/components/ui/Switch';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/hooks/useToast';
import * as legalApi from '@/api/admin/legal';
import type { LegalSection } from '@/types';

export default function LegalEditPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new' || !id;
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [isActive, setIsActive] = useState(true);
  const [sections, setSections] = useState<LegalSection[]>([{ heading: '', body: '' }]);

  useEffect(() => {
    if (isNew || !id) return;
    legalApi.listLegal()
      .then((docs) => {
        const found = docs.find((d) => d.id === id);
        if (!found) throw new Error('Not found');
        setSlug(found.slug);
        setTitle(found.title);
        setSummary(found.summary);
        setVersion(found.version);
        setIsActive(found.isActive);
        setSections(found.sections.length ? found.sections : [{ heading: '', body: '' }]);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const updateSection = (idx: number, patch: Partial<LegalSection>) => {
    setSections((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const addSection = () => setSections((prev) => [...prev, { heading: '', body: '' }]);
  const removeSection = (idx: number) => setSections((prev) => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        slug, title, summary,
        version,
        sections: sections.filter((s) => s.heading.trim() && s.body.trim()),
        isActive,
      };
      if (isNew) {
        await legalApi.createLegal(payload);
        toast.success('Created');
      } else {
        await legalApi.updateLegal(id!, payload);
        toast.success('Saved');
      }
      navigate('/admin/legal');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <Alert variant="danger">{error}</Alert>;

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={() => navigate('/admin/legal')}><ArrowLeft size={16} /> Back</Button>

      <Card>
        <CardHeader><CardTitle>{isNew ? 'New legal document' : 'Edit legal document'}</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Slug" required>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} disabled={!isNew} placeholder="privacy-policy" />
            </FormField>
            <FormField label="Version" required>
              <Input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.0.0" />
            </FormField>
          </div>
          <FormField label="Title" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </FormField>
          <FormField label="Summary">
            <Textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={500} showCount />
          </FormField>
          <div className="flex items-center gap-2">
            <Switch checked={isActive} onChange={(e) => setIsActive(e.target.checked)} label="Active" />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Sections</CardTitle>
            <Button size="sm" variant="outline" onClick={addSection}><Plus size={14} /> Add section</Button>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          {sections.map((s, idx) => (
            <div key={idx} className="rounded-md border border-gray-200 p-3 dark:border-gray-800 space-y-2">
              <div className="flex items-center gap-2">
                <Input value={s.heading} onChange={(e) => updateSection(idx, { heading: e.target.value })} placeholder="Heading" />
                <Button variant="ghost" size="icon" onClick={() => removeSection(idx)} disabled={sections.length === 1} aria-label="Remove"><Trash2 size={14} /></Button>
              </div>
              <Textarea rows={4} value={s.body} onChange={(e) => updateSection(idx, { body: e.target.value })} placeholder="Body" />
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => navigate('/admin/legal')}>Cancel</Button>
        <Button loading={saving} onClick={handleSave}>{isNew ? 'Create' : 'Save'}</Button>
      </div>
    </div>
  );
}