import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Camera, CheckCircle2, Save, Trash2, UserRound } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import * as fieldsApi from '@/api/public/fields';
import * as profileApi from '@/api/innovator/profile';
import { formatDate } from '@/utils/formatDate';
import type { Field, User } from '@/types';

interface ProfileForm {
  fullName: string;
  location: string;
  phone: string;
  whatsapp: string;
  profession: string;
  field: string;
  bio: string;
  skills: string;
  linkedinUrl: string;
  portfolioUrl: string;
}

function toProfileForm(user: User): ProfileForm {
  return {
    fullName: user.fullName ?? '',
    location: user.location ?? '',
    phone: user.phone ?? '',
    whatsapp: user.whatsapp ?? '',
    profession: user.profession ?? '',
    field: user.field?.id ?? '',
    bio: user.bio ?? '',
    skills: (user.skills ?? []).join(', '),
    linkedinUrl: user.linkedinUrl ?? '',
    portfolioUrl: user.portfolioUrl ?? '',
  };
}

export default function ProfilePage() {
  const { updateUser } = useAuth();
  const toast = useToast();
  const avatarInput = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldsError, setFieldsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setFieldsError(null);
    const [profileResult, fieldsResult] = await Promise.allSettled([
      profileApi.getProfile(),
      fieldsApi.listFields(),
    ]);

    if (profileResult.status === 'fulfilled') {
      setProfile(profileResult.value.user);
      setForm(toProfileForm(profileResult.value.user));
    } else {
      setLoadError(profileResult.reason instanceof Error
        ? profileResult.reason.message
        : 'Failed to load your profile');
    }

    if (fieldsResult.status === 'fulfilled') {
      setFields(fieldsResult.value.filter((field) => field.isActive));
    } else {
      setFieldsError(fieldsResult.reason instanceof Error
        ? fieldsResult.reason.message
        : 'Failed to load fields');
    }
    setLoading(false);
  }, []);

  useEffect(() => { void loadProfile(); }, [loadProfile]);

  const fieldOptions = useMemo(() => {
    const options = fields.map((field) => ({ value: field.id, label: field.name }));
    if (profile?.field && !fields.some((field) => field.id === profile.field?.id)) {
      options.unshift({ value: profile.field.id, label: `${profile.field.name} (inactive)` });
    }
    return options;
  }, [fields, profile]);

  const updateForm = (key: keyof ProfileForm, value: string) => {
    setForm((current) => current ? { ...current, [key]: value } : current);
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !profile) return;
    if (!form.fullName.trim()) {
      toast.error('Full name is required');
      return;
    }

    const skills = form.skills.split(',').map((skill) => skill.trim()).filter(Boolean);
    setSaving(true);
    try {
      const saved = await profileApi.updateProfile({
        fullName: form.fullName.trim(),
        location: form.location.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        profession: form.profession.trim(),
        field: form.field || null,
        bio: form.bio.trim(),
        skills,
        linkedinUrl: form.linkedinUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
      });
      const selectedField = fields.find((field) => field.id === form.field);
      setProfile((current) => current ? {
        ...current,
        fullName: form.fullName.trim(),
        location: form.location.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        profession: form.profession.trim(),
        field: selectedField ? { id: selectedField.id, name: selectedField.name, slug: selectedField.slug } : null,
        bio: form.bio.trim(),
        skills,
        linkedinUrl: form.linkedinUrl.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
      } : current);
      updateUser({ fullName: saved.fullName, avatarUrl: saved.avatarUrl });
      toast.success('Profile updated');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Choose an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller');
      return;
    }

    setUploadingAvatar(true);
    try {
      const result = await profileApi.uploadAvatar(file);
      setProfile((current) => current ? { ...current, avatarUrl: result.avatarUrl } : current);
      updateUser({ avatarUrl: result.avatarUrl });
      toast.success('Profile photo updated');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to upload profile photo');
    } finally {
      setUploadingAvatar(false);
      if (avatarInput.current) avatarInput.current.value = '';
    }
  };

  const removeAvatar = async () => {
    if (!profile?.avatarUrl) return;
    setRemovingAvatar(true);
    try {
      await profileApi.removeAvatar();
      setProfile((current) => current ? { ...current, avatarUrl: '' } : current);
      updateUser({ avatarUrl: '' });
      toast.success('Profile photo removed');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove profile photo');
    } finally {
      setRemovingAvatar(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
        <div className="h-64 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
        <div className="h-96 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
      </div>
    );
  }

  if (loadError || !profile || !form) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My profile</h1>
        <Alert variant="danger" title="Could not load profile">{loadError || 'Profile data is unavailable.'}</Alert>
        <Button variant="outline" onClick={() => void loadProfile()}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">My profile</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Keep your information current so collaborators can learn about you.
        </p>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-center gap-5">
          <Avatar src={profile.avatarUrl} name={profile.fullName} size="xl" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{profile.fullName}</h2>
              <StatusBadge status={profile.status} />
              {profile.emailVerified && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={14} /> Email verified
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {profile.profession || 'Add your profession'}{profile.field ? ` · ${profile.field.name}` : ''}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Member since {formatDate(profile.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={avatarInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void uploadAvatar(event.target.files?.[0])}
            />
            <Button
              variant="outline"
              loading={uploadingAvatar}
              onClick={() => avatarInput.current?.click()}
            >
              <Camera size={16} /> Change photo
            </Button>
            {profile.avatarUrl && (
              <Button
                variant="ghost"
                loading={removingAvatar}
                onClick={() => void removeAvatar()}
                aria-label="Remove profile photo"
              >
                <Trash2 size={16} /> Remove
              </Button>
            )}
          </div>
        </CardBody>
      </Card>

      {fieldsError && (
        <Alert variant="warning" title="Fields unavailable">
          {fieldsError} You can still update the rest of your profile.
        </Alert>
      )}

      <form onSubmit={(event) => void saveProfile(event)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Personal information</CardTitle></CardHeader>
          <CardBody className="grid gap-4 md:grid-cols-2">
            <FormField label="Full name" htmlFor="fullName" required>
              <Input
                id="fullName"
                value={form.fullName}
                onChange={(event) => updateForm('fullName', event.target.value)}
                autoComplete="name"
                required
                maxLength={100}
              />
            </FormField>
            <FormField label="Email address" htmlFor="email" hint="Email address cannot be changed here.">
              <Input id="email" value={profile.email} disabled />
            </FormField>
            <FormField label="Profession" htmlFor="profession">
              <Input
                id="profession"
                value={form.profession}
                onChange={(event) => updateForm('profession', event.target.value)}
                placeholder="e.g. Mechanical engineer"
                maxLength={100}
              />
            </FormField>
            <FormField label="Primary field" htmlFor="field">
              <Select
                id="field"
                value={form.field}
                onChange={(event) => updateForm('field', event.target.value)}
                options={fieldOptions}
                placeholder="Select a field"
              />
            </FormField>
            <FormField label="Location" htmlFor="location">
              <Input
                id="location"
                value={form.location}
                onChange={(event) => updateForm('location', event.target.value)}
                placeholder="Town or county"
                autoComplete="address-level2"
                maxLength={120}
              />
            </FormField>
            <FormField label="Skills" htmlFor="skills" hint="Separate skills with commas.">
              <Input
                id="skills"
                value={form.skills}
                onChange={(event) => updateForm('skills', event.target.value)}
                placeholder="Design, prototyping, research"
              />
            </FormField>
            <FormField label="Phone number" htmlFor="phone">
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(event) => updateForm('phone', event.target.value)}
                autoComplete="tel"
              />
            </FormField>
            <FormField label="WhatsApp number" htmlFor="whatsapp">
              <Input
                id="whatsapp"
                type="tel"
                value={form.whatsapp}
                onChange={(event) => updateForm('whatsapp', event.target.value)}
              />
            </FormField>
            <div className="md:col-span-2">
              <FormField label="About you" htmlFor="bio">
                <Textarea
                  id="bio"
                  value={form.bio}
                  onChange={(event) => updateForm('bio', event.target.value)}
                  rows={5}
                  maxLength={500}
                  showCount
                  placeholder="Share your interests, experience, or what you hope to build."
                />
              </FormField>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Links</CardTitle></CardHeader>
          <CardBody className="grid gap-4 md:grid-cols-2">
            <FormField label="LinkedIn profile" htmlFor="linkedinUrl">
              <Input
                id="linkedinUrl"
                type="url"
                value={form.linkedinUrl}
                onChange={(event) => updateForm('linkedinUrl', event.target.value)}
                placeholder="https://www.linkedin.com/in/..."
              />
            </FormField>
            <FormField label="Portfolio or website" htmlFor="portfolioUrl">
              <Input
                id="portfolioUrl"
                type="url"
                value={form.portfolioUrl}
                onChange={(event) => updateForm('portfolioUrl', event.target.value)}
                placeholder="https://example.com"
              />
            </FormField>
          </CardBody>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            <Save size={16} /> Save changes
          </Button>
        </div>
      </form>

      <Card>
        <CardBody className="flex items-start gap-3">
          <UserRound size={20} className="mt-0.5 text-gray-400" />
          <div>
            <h2 className="font-medium text-gray-900 dark:text-gray-100">Account information</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Your account is {profile.status}. Contact support if you need help with account access.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
