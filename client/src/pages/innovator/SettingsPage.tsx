import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Select } from '@/components/ui/Select';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/hooks/useToast';
import * as fieldsApi from '@/api/public/fields';
import * as settingsApi from '@/api/innovator/settings';
import type { Field, InnovationStage, UserSettings } from '@/types';

export default function SettingsPage() {
  const toast = useToast();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, fieldResult] = await Promise.all([settingsApi.getMySettings(), fieldsApi.listFields()]);
      setSettings(result);
      setFields(fieldResult.filter((field) => field.isActive));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      setSettings(await settingsApi.updateMySettings(settings));
      toast.success('Settings saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const set = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    setSettings((current) => current ? { ...current, [key]: value } : current);
  };

  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;
  if (error || !settings) return <Alert variant="danger">{error || 'Settings unavailable'}</Alert>;

  const toggleRows: { key: keyof UserSettings; label: string; description: string }[] = [
    { key: 'showContact', label: 'Show contact details', description: 'Allow visitors to see your phone and WhatsApp details.' },
    { key: 'showEmail', label: 'Show email address', description: 'Include your email on your public profile.' },
    { key: 'allowCollaborationRequests', label: 'Accept collaboration requests', description: 'Let other innovators request to work with you.' },
    { key: 'notifyEmail', label: 'Email notifications', description: 'Receive important account updates by email.' },
    { key: 'notifySms', label: 'SMS notifications', description: 'Receive selected updates by SMS.' },
    { key: 'notifyInapp', label: 'In-app notifications', description: 'Show updates in the notification center.' },
    { key: 'notifyCollaboration', label: 'Collaboration alerts', description: 'Notify me about collaboration activity.' },
    { key: 'notifyComments', label: 'Comment alerts', description: 'Notify me when someone comments on my work.' },
  ];

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Settings</h1><p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Manage privacy and notification preferences.</p></div>
        <Button type="submit" loading={saving}><Save size={16} /> Save settings</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Profile and projects</CardTitle></CardHeader>
        <CardBody className="grid gap-4 md:grid-cols-2">
          <FormField label="Profile visibility">
            <Select value={settings.profileVisibility} onChange={(event) => set('profileVisibility', event.target.value as UserSettings['profileVisibility'])} options={[{ value: 'public', label: 'Public' }, { value: 'registered_only', label: 'Registered users only' }]} />
          </FormField>
          <FormField label="Language">
            <Select value={settings.language} onChange={(event) => set('language', event.target.value as UserSettings['language'])} options={[{ value: 'en', label: 'English' }, { value: 'sw', label: 'Kiswahili' }]} />
          </FormField>
          <FormField label="Default field">
            <Select value={settings.defaultField || ''} onChange={(event) => set('defaultField', event.target.value || null)} placeholder="No default" options={fields.map((field) => ({ value: field.id, label: field.name }))} />
          </FormField>
          <FormField label="Default project stage">
            <Select value={settings.defaultStage} onChange={(event) => set('defaultStage', event.target.value as InnovationStage)} options={[{ value: 'concept', label: 'Concept' }, { value: 'prototype', label: 'Prototype' }, { value: 'live', label: 'Live' }, { value: 'patented', label: 'Patented' }]} />
          </FormField>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Privacy and notifications</CardTitle></CardHeader>
        <CardBody className="divide-y divide-gray-100 dark:divide-gray-800">
          {toggleRows.map((row) => (
            <label key={row.key} className="flex cursor-pointer items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
              <span><span className="block text-sm font-medium text-gray-900 dark:text-gray-100">{row.label}</span><span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{row.description}</span></span>
              <input type="checkbox" checked={Boolean(settings[row.key])} onChange={(event) => set(row.key, event.target.checked as never)} className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500" />
            </label>
          ))}
        </CardBody>
      </Card>
    </form>
  );
}
