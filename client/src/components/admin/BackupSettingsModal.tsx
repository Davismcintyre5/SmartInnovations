import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { FormField } from '@/components/ui/FormField';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/hooks/useToast';
import { BACKUP_FREQUENCIES } from '@/utils/constants';
import * as settingsApi from '@/api/admin/settings';
import type { AdminBackupSettings, BackupFrequency } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function BackupSettingsModal({ open, onClose, onSaved }: Props) {
  const toast = useToast();
  const [settings, setSettings] = useState<AdminBackupSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    settingsApi
      .getBackupSettings()
      .then(setSettings)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [open]);

  const update = (patch: Partial<AdminBackupSettings['backup']>) => {
    if (!settings) return;
    setSettings({ ...settings, backup: { ...settings.backup, ...patch } });
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await settingsApi.updateBackupSettings(settings.backup);
      setSettings(updated);
      toast.success('Auto-backup settings saved');
      onSaved();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg">
      <ModalHeader title="Auto-backup settings" onClose={onClose} />
      <ModalBody>
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : settings ? (
          <div className="space-y-4">
            <Switch
              checked={settings.backup.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              label="Enable scheduled backups"
              description="When enabled, a backup runs automatically on the schedule below."
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <FormField label="Frequency">
                <Select
                  value={settings.backup.frequency}
                  onChange={(e) => update({ frequency: e.target.value as BackupFrequency })}
                  options={BACKUP_FREQUENCIES.map((f) => ({ value: f, label: f }))}
                />
              </FormField>
              <FormField label="Hour (0-23)">
                <Input
                  type="number"
                  min={0}
                  max={23}
                  value={settings.backup.hour}
                  onChange={(e) => update({ hour: parseInt(e.target.value, 10) || 0 })}
                />
              </FormField>
              <FormField label="Minute (0-59)">
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={settings.backup.minute}
                  onChange={(e) => update({ minute: parseInt(e.target.value, 10) || 0 })}
                />
              </FormField>
            </div>

            {settings.backup.frequency === 'weekly' && (
              <FormField label="Day of week (0=Sunday, 6=Saturday)">
                <Input
                  type="number"
                  min={0}
                  max={6}
                  value={settings.backup.dayOfWeek}
                  onChange={(e) => update({ dayOfWeek: parseInt(e.target.value, 10) || 0 })}
                />
              </FormField>
            )}

            {settings.backup.frequency === 'monthly' && (
              <FormField label="Day of month (1-28)">
                <Input
                  type="number"
                  min={1}
                  max={28}
                  value={settings.backup.dayOfMonth}
                  onChange={(e) => update({ dayOfMonth: parseInt(e.target.value, 10) || 1 })}
                />
              </FormField>
            )}

            <FormField label="Keep last N backups">
              <Input
                type="number"
                min={1}
                value={settings.backup.keepLast}
                onChange={(e) => update({ keepLast: parseInt(e.target.value, 10) || 10 })}
              />
            </FormField>

            <div className="border-t border-gray-200 pt-3 dark:border-gray-800">
              <Switch
                checked={settings.backup.emailOnCompletion}
                onChange={(e) => update({ emailOnCompletion: e.target.checked })}
                label="Email on completion"
                description="Send a download link by email after each backup."
              />
              {settings.backup.emailOnCompletion && (
                <FormField label="Email recipients" hint="Comma separated">
                  <Input
                    value={settings.backup.emailRecipients.join(', ')}
                    onChange={(e) =>
                      update({
                        emailRecipients: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    placeholder="admin@rvnp.ac.ke, ops@rvnp.ac.ke"
                  />
                </FormField>
              )}
            </div>
          </div>
        ) : null}
      </ModalBody>
      <ModalFooter>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave} loading={saving} disabled={!settings}>
          Save
        </Button>
      </ModalFooter>
    </Modal>
  );
}