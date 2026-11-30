import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ImagePlus, Send, Trash2, Upload } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import * as fieldsApi from '@/api/public/fields';
import * as innovationsApi from '@/api/innovator/innovations';
import { MAX_INNOVATION_IMAGE_SIZE_BYTES, MAX_INNOVATION_IMAGES, MAX_TAGS, INNOVATION_STAGES, STAGE_LABELS } from '@/utils/constants';
import { formatDate } from '@/utils/formatDate';
import { useToast } from '@/hooks/useToast';
import { isUrl } from '@/utils/validators';
import type { Field, Innovation, InnovationPayload, InnovationStage } from '@/types';

interface InnovationForm {
  title: string;
  oneLiner: string;
  field: string;
  stage: InnovationStage;
  tags: string;
  problem: string;
  solution: string;
  videoUrl: string;
  collaborationNeeds: string;
}

const EMPTY_FORM: InnovationForm = {
  title: '',
  oneLiner: '',
  field: '',
  stage: 'concept',
  tags: '',
  problem: '',
  solution: '',
  videoUrl: '',
  collaborationNeeds: '',
};
const MAX_IMAGE_SIZE_MB = MAX_INNOVATION_IMAGE_SIZE_BYTES / (1024 * 1024);

function toForm(item: Pick<Innovation, 'title' | 'oneLiner' | 'field' | 'stage' | 'tags' | 'problem' | 'solution' | 'videoUrl' | 'collaborationNeeds'>): InnovationForm {
  return {
    title: item.title,
    oneLiner: item.oneLiner,
    field: item.field?.id ?? '',
    stage: item.stage,
    tags: item.tags.join(', '),
    problem: item.problem,
    solution: item.solution,
    videoUrl: item.videoUrl,
    collaborationNeeds: item.collaborationNeeds.join(', '),
  };
}

function splitList(value: string) {
  return value.split(',').map((part) => part.trim()).filter(Boolean);
}

export default function InnovationEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const imageInput = useRef<HTMLInputElement>(null);
  const [item, setItem] = useState<Innovation | null>(null);
  const [form, setForm] = useState<InnovationForm>(EMPTY_FORM);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [fieldsError, setFieldsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingImage, setRemovingImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const loadInnovation = useCallback(async () => {
    if (!id) {
      setItem(null);
      setForm(EMPTY_FORM);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await innovationsApi.getOwn(id);
      if (!result || !Array.isArray(result.images)) {
        throw new Error('Unexpected innovation response');
      }
      setItem(result);
      setForm(toForm(result.pendingRevision ?? result));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load innovation');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void loadInnovation(); }, [loadInnovation]);

  useEffect(() => {
    let active = true;
    fieldsApi.listFields()
      .then((result) => {
        if (!Array.isArray(result)) throw new Error('Unexpected fields response');
        if (active) setFields(result.filter((field) => field.isActive));
      })
      .catch((e) => {
        if (active) setFieldsError(e instanceof Error ? e.message : 'Failed to load fields');
      });
    return () => { active = false; };
  }, []);

  const pendingRevision = item?.pendingRevision ?? null;
  const fieldOptions = useMemo(() => {
    const options = fields.map((field) => ({ value: field.id, label: field.name }));
    const currentField = pendingRevision?.field ?? item?.field;
    if (currentField && !fields.some((field) => field.id === currentField.id)) {
      options.unshift({ value: currentField.id, label: `${currentField.name} (inactive)` });
    }
    return options;
  }, [fields, item, pendingRevision]);

  const editableImages = pendingRevision?.images ?? item?.images ?? [];
  const canEdit = !item
    || item.status === 'draft'
    || item.status === 'rejected'
    || (item.status === 'published' && pendingRevision?.status !== 'pending');
  const canSubmit = item?.status === 'draft'
    || item?.status === 'rejected'
    || (item?.status === 'published' && pendingRevision?.status !== 'pending');

  const updateForm = <K extends keyof InnovationForm>(key: K, value: InnovationForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const buildPayload = (): InnovationPayload | null => {
    const title = form.title.trim();
    const oneLiner = form.oneLiner.trim();
    if (!title || !oneLiner || !form.field) {
      toast.error('Add a title, one-line summary, and field before continuing');
      return null;
    }

    const tags = splitList(form.tags);
    if (tags.length > MAX_TAGS) {
      toast.error(`Use no more than ${MAX_TAGS} tags`);
      return null;
    }
    if (form.videoUrl.trim() && !isUrl(form.videoUrl.trim())) {
      toast.error('Enter a valid http or https video link');
      return null;
    }

    return {
      title,
      oneLiner,
      field: form.field,
      stage: form.stage,
      tags,
      problem: form.problem.trim(),
      solution: form.solution.trim(),
      videoUrl: form.videoUrl.trim(),
      collaborationNeeds: splitList(form.collaborationNeeds),
    };
  };

  const applyUpdatedInnovation = (updated: Innovation) => {
    const selectedField = fields.find((field) => field.id === form.field);
    const next = {
      ...updated,
      field: selectedField
        && item?.status !== 'published'
        ? { id: selectedField.id, name: selectedField.name, slug: selectedField.slug }
        : item?.field ?? null,
      pendingRevision: updated.pendingRevision
        ? {
          ...updated.pendingRevision,
          field: selectedField
            ? { id: selectedField.id, name: selectedField.name, slug: selectedField.slug }
            : item?.pendingRevision?.field ?? item?.field ?? null,
        }
        : updated.pendingRevision,
    };
    setItem(next);
    setForm(toForm(next.pendingRevision ?? next));
    return next;
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = buildPayload();
    if (!payload) return;

    setSaving(true);
    try {
      if (!id) {
        const created = await innovationsApi.create(payload);
        toast.success('Draft created. Add images before submitting it for review.');
        navigate(`/portal/innovations/${created.id}`, { replace: true });
        return;
      }

      const updated = await innovationsApi.update(id, payload);
      applyUpdatedInnovation(updated);
      toast.success(item?.status === 'published'
        ? 'Revision draft saved. Your published version remains visible.'
        : 'Innovation saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save innovation');
    } finally {
      setSaving(false);
    }
  };

  const uploadImages = async (files: FileList | null) => {
    if (!files || !id || !item) return;
    const selected = Array.from(files);
    if (imageInput.current) imageInput.current.value = '';
    if (selected.length + editableImages.length > MAX_INNOVATION_IMAGES) {
      toast.error(`You can add up to ${MAX_INNOVATION_IMAGES} images`);
      return;
    }
    const invalidFile = selected.find((file) => !file.type.startsWith('image/'));
    if (invalidFile) {
      toast.error('Choose image files only');
      return;
    }
    const oversizedFile = selected.find((file) => file.size > MAX_INNOVATION_IMAGE_SIZE_BYTES);
    if (oversizedFile) {
      toast.error(`Each image must be ${MAX_IMAGE_SIZE_MB} MB or smaller`);
      return;
    }

    setUploading(true);
    try {
      const updated = await innovationsApi.uploadImages(id, selected);
      applyUpdatedInnovation(updated);
      toast.success('Images uploaded');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to upload images');
    } finally {
      setUploading(false);
      if (imageInput.current) imageInput.current.value = '';
    }
  };

  const removeImage = async (publicId: string) => {
    if (!id || !item || removingImage) return;
    setRemovingImage(publicId);
    try {
      const updated = await innovationsApi.removeImage(id, publicId);
      applyUpdatedInnovation(updated);
      toast.success('Image removed');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove image');
    } finally {
      setRemovingImage(null);
    }
  };

  const submitForReview = async () => {
    if (!id || !item) return;
    if (editableImages.length === 0) {
      toast.error('Add at least one image before submitting for review');
      return;
    }
    const payload = buildPayload();
    if (!payload) return;
    setSubmitting(true);
    try {
      const saved = await innovationsApi.update(id, payload);
      applyUpdatedInnovation(saved);
      const updated = await innovationsApi.submitForReview(id);
      applyUpdatedInnovation(updated);
      toast.success('Innovation submitted for review');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit innovation');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteDraft = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await innovationsApi.remove(id);
      toast.success('Draft deleted');
      navigate('/portal/innovations');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete draft');
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;
  if (error) {
    return (
      <div className="space-y-4">
        <Alert variant="danger" title="Could not load innovation">{error}</Alert>
        <Button variant="outline" onClick={() => void loadInnovation()}>Try again</Button>
        <Link to="/portal/innovations" className="ml-2 text-sm text-brand-600 hover:underline dark:text-brand-400">
          Back to my innovations
        </Link>
      </div>
    );
  }

  const displayedVersion = pendingRevision ?? item;
  const tags = displayedVersion?.tags ?? splitList(form.tags);
  const collaborationNeeds = displayedVersion?.collaborationNeeds ?? splitList(form.collaborationNeeds);
  const videoUrl = displayedVersion?.videoUrl && isUrl(displayedVersion.videoUrl) ? displayedVersion.videoUrl : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/portal/innovations"
            className="mb-2 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400"
          >
            <ArrowLeft size={15} /> My innovations
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
            {displayedVersion ? displayedVersion.title : 'Create an innovation'}
          </h1>
          {item && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={item.status} />
              {pendingRevision && (
                <Badge variant={pendingRevision.status === 'rejected' ? 'danger' : 'warning'}>
                  Update {pendingRevision.status}
                </Badge>
              )}
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Created {formatDate(item.createdAt)}
              </span>
            </div>
          )}
        </div>
        {item?.status === 'published' && (
          <Link
            to={`/innovations/${item.id}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-gray-300 px-3 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <ExternalLink size={15} /> View public page
          </Link>
        )}
      </div>

      {item?.status === 'rejected' && item.rejectionReason && !pendingRevision && (
        <Alert variant="danger" title="Changes requested">
          {item.rejectionReason}
        </Alert>
      )}
      {pendingRevision?.rejectionReason && (
        <Alert variant="danger" title="Update changes requested">
          {pendingRevision.rejectionReason}
        </Alert>
      )}
      {item?.status === 'pending' && (
        <Alert variant="info" title="Under review">
          Your innovation is waiting for review.
        </Alert>
      )}
      {pendingRevision?.status === 'pending' && (
        <Alert variant="info" title="Update under review">
          Your existing published version remains visible while the proposed update is reviewed.
        </Alert>
      )}
      {item?.status === 'published' && !pendingRevision && (
        <Alert variant="info">
          Changes are saved as a separate revision. The current published version stays visible until the update is approved.
        </Alert>
      )}
      {item?.status === 'published' && pendingRevision?.status === 'draft' && (
        <Alert variant="info">
          Your revision is saved privately. Submit it for review when it is ready; your published version remains unchanged.
        </Alert>
      )}
      {item?.status === 'inactive' && (
        <Alert variant="warning">
          This innovation is inactive. Contact an administrator if you need help restoring it.
        </Alert>
      )}
      {fieldsError && <Alert variant="danger" title="Fields unavailable">{fieldsError}</Alert>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{canEdit ? 'Project details' : 'Innovation details'}</CardTitle>
            </CardHeader>
            <CardBody>
              {canEdit ? (
                <form id="innovation-form" onSubmit={(event) => void save(event)} className="space-y-4">
                  <FormField label="Project title" htmlFor="title" required>
                    <Input
                      id="title"
                      value={form.title}
                      onChange={(event) => updateForm('title', event.target.value)}
                      maxLength={120}
                      required
                      placeholder="Give your innovation a clear name"
                    />
                  </FormField>
                  <FormField label="One-line summary" htmlFor="oneLiner" required>
                    <Input
                      id="oneLiner"
                      value={form.oneLiner}
                      onChange={(event) => updateForm('oneLiner', event.target.value)}
                      maxLength={160}
                      required
                      placeholder="Describe the solution in one sentence"
                    />
                  </FormField>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Field" htmlFor="field" required>
                      <Select
                        id="field"
                        required
                        value={form.field}
                        onChange={(event) => updateForm('field', event.target.value)}
                        options={fieldOptions}
                        placeholder="Choose a field"
                      />
                    </FormField>
                    <FormField label="Stage" htmlFor="stage" required>
                      <Select
                        id="stage"
                        value={form.stage}
                        onChange={(event) => updateForm('stage', event.target.value as InnovationStage)}
                        options={INNOVATION_STAGES.map((stage) => ({
                          value: stage,
                          label: STAGE_LABELS[stage],
                        }))}
                      />
                    </FormField>
                  </div>
                  <FormField label="Problem" htmlFor="problem" hint="What need or challenge does this address?">
                    <Textarea
                      id="problem"
                      value={form.problem}
                      onChange={(event) => updateForm('problem', event.target.value)}
                      rows={4}
                      maxLength={2000}
                      showCount
                    />
                  </FormField>
                  <FormField label="Solution" htmlFor="solution" hint="How does your project solve the problem?">
                    <Textarea
                      id="solution"
                      value={form.solution}
                      onChange={(event) => updateForm('solution', event.target.value)}
                      rows={4}
                      maxLength={2000}
                      showCount
                    />
                  </FormField>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Tags" htmlFor="tags" hint={`Separate with commas; up to ${MAX_TAGS}.`}>
                      <Input
                        id="tags"
                        value={form.tags}
                        onChange={(event) => updateForm('tags', event.target.value)}
                        placeholder="Solar, water, agriculture"
                      />
                    </FormField>
                    <FormField label="Collaboration needs" htmlFor="collaborationNeeds" hint="List skills or resources you need.">
                      <Input
                        id="collaborationNeeds"
                        value={form.collaborationNeeds}
                        onChange={(event) => updateForm('collaborationNeeds', event.target.value)}
                        placeholder="Electronics, testing"
                      />
                    </FormField>
                  </div>
                  <FormField label="Video link" htmlFor="videoUrl" hint="Optional link to a project video.">
                    <Input
                      id="videoUrl"
                      type="url"
                      value={form.videoUrl}
                      onChange={(event) => updateForm('videoUrl', event.target.value)}
                      placeholder="https://..."
                    />
                  </FormField>
                  <div className="flex justify-end">
                    <Button type="submit" form="innovation-form" loading={saving} disabled={submitting}>
                      {item?.status === 'published' ? 'Save revision draft' : id ? 'Save changes' : 'Save draft'}
                    </Button>
                  </div>
                </form>
              ) : item ? (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">One-line summary</p>
                    <p className="mt-1 text-gray-900 dark:text-gray-100">{displayedVersion?.oneLiner}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Field</p>
                      <p className="mt-1 text-gray-900 dark:text-gray-100">{displayedVersion?.field?.name ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Stage</p>
                      <p className="mt-1 text-gray-900 dark:text-gray-100">{displayedVersion ? STAGE_LABELS[displayedVersion.stage] : '—'}</p>
                    </div>
                  </div>
                  {displayedVersion?.problem && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Problem</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{displayedVersion.problem}</p>
                    </div>
                  )}
                  {displayedVersion?.solution && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Solution</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{displayedVersion.solution}</p>
                    </div>
                  )}
                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline dark:text-brand-400"
                    >
                      Watch project video <ExternalLink size={14} />
                    </a>
                  )}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}
                    </div>
                  )}
                  {collaborationNeeds.length > 0 && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Looking for</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {collaborationNeeds.map((need) => <Badge key={need} variant="outline">{need}</Badge>)}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <EmptyState title="Start with the basics" description="Add a title, summary, field, and stage to save your draft." />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle>Project images ({editableImages.length}/{MAX_INNOVATION_IMAGES})</CardTitle>
                {canEdit && item && editableImages.length < MAX_INNOVATION_IMAGES && (
                  <>
                    <input
                      ref={imageInput}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(event) => void uploadImages(event.target.files)}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      loading={uploading}
                      disabled={submitting}
                      onClick={() => imageInput.current?.click()}
                    >
                      <Upload size={15} /> Add images
                    </Button>
                  </>
                )}
              </div>
            </CardHeader>
            <CardBody>
              {!item || editableImages.length === 0 ? (
                <EmptyState
                  icon={<ImagePlus size={24} />}
                  title="No images added"
                  description={item ? 'Add at least one image before submitting for review.' : 'Save this draft first, then add images to submit it for review.'}
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {editableImages.map((image, index) => (
                    <div key={image.publicId} className="group relative overflow-hidden rounded-md border border-gray-200 dark:border-gray-800">
                      <img src={image.url} alt={`${displayedVersion?.title ?? item.title} image ${index + 1}`} className="h-40 w-full object-cover" />
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => void removeImage(image.publicId)}
                          aria-label={`Remove image ${index + 1}`}
                          disabled={removingImage !== null}
                          className="absolute right-2 top-2 rounded-md bg-black/70 p-2 text-white opacity-100 transition-opacity disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {canEdit && item && editableImages.length === 0 && (
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                  Images must be under {MAX_IMAGE_SIZE_MB} MB each. Up to {MAX_INNOVATION_IMAGES} images are allowed.
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Publishing</CardTitle></CardHeader>
            <CardBody className="space-y-4">
              {item ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-500 dark:text-gray-400">Status</span>
                    <StatusBadge status={item.status} />
                  </div>
                  {canSubmit && (
                    <>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {item.status === 'published'
                          ? 'Submit your proposed changes for review. The currently published version stays visible until approval.'
                          : 'Save your changes and add at least one image before submitting for review.'}
                      </p>
                      <Button
                        fullWidth
                        loading={submitting}
                        disabled={editableImages.length === 0 || saving || uploading}
                        onClick={() => void submitForReview()}
                      >
                        <Send size={16} /> {item.status === 'published' ? 'Submit update for review' : 'Submit for review'}
                      </Button>
                      {item.status === 'draft' && (
                        <Button
                          fullWidth
                          variant="danger"
                          onClick={() => setDeleteOpen(true)}
                        >
                          <Trash2 size={16} /> Delete draft
                        </Button>
                      )}
                    </>
                  )}
                  {item.status === 'published' && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {item.views.toLocaleString()} public views
                    </p>
                  )}
                  {item.status === 'published' && pendingRevision?.status === 'pending' && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Your update is queued for review. You can edit it again after the review is complete.
                    </p>
                  )}
                  {item.status === 'pending' && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This innovation is waiting for its initial review.
                    </p>
                  )}
                  {item.status === 'inactive' && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This innovation cannot be submitted in its current status.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Save the draft first. You can then upload images and submit it for review.
                </p>
              )}
            </CardBody>
          </Card>

          {item && (
            <Card>
              <CardHeader><CardTitle>Project stats</CardTitle></CardHeader>
              <CardBody className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">Views</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{item.views.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">Created</span>
                  <span className="text-gray-900 dark:text-gray-100">{formatDate(item.createdAt)}</span>
                </div>
                {item.publishedAt && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Published</span>
                    <span className="text-gray-900 dark:text-gray-100">{formatDate(item.publishedAt)}</span>
                  </div>
                )}
              </CardBody>
            </Card>
          )}
        </aside>
      </div>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} disableClose={deleting}>
        <ModalHeader title="Delete draft?" onClose={() => { if (!deleting) setDeleteOpen(false); }} />
        <ModalBody>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            This permanently deletes the draft and its uploaded images. This action cannot be undone.
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={() => void deleteDraft()}>Delete draft</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
