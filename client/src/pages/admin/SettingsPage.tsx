import { useEffect, useState } from 'react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Switch } from '@/components/ui/Switch';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/ui/FormField';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { useToast } from '@/hooks/useToast';
import { useSite } from '@/context/SiteContext';
import { BACKUP_FREQUENCIES } from '@/utils/constants';
import * as settingsApi from '@/api/admin/settings';
import type { SiteSettings, AdminBackupSettings, BackupFrequency } from '@/types';

export default function SettingsPage() {
  const toast = useToast();
  const { refresh: refreshSite } = useSite();
  const [tab, setTab] = useState('site');
  const [site, setSite] = useState<SiteSettings | null>(null);
  const [backup, setBackup] = useState<AdminBackupSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSite, setSavingSite] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([settingsApi.getSiteSettings(), settingsApi.getBackupSettings()])
      .then(([s, b]) => { setSite(s); setBackup(b); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed'))
      .finally(() => setLoading(false));
  }, []);

  const saveSite = async () => {
    if (!site) return;
    setSavingSite(true);
    try {
      const updated = await settingsApi.updateSiteSettings(site);
      setSite(updated);
      await refreshSite();
      toast.success('Site settings saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSavingSite(false);
    }
  };

  const saveBackup = async () => {
    if (!backup) return;
    setSavingBackup(true);
    try {
      const updated = await settingsApi.updateBackupSettings(backup.backup);
      setBackup(updated);
      toast.success('Backup settings saved');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSavingBackup(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <Alert variant="danger">{error}</Alert>;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Settings</h1>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="site">Site</TabsTrigger>
          <TabsTrigger value="backup">Backup</TabsTrigger>
        </TabsList>

        <div className="mt-4">
          <TabsContent value="site">
            {site && (
              <Card>
                <CardBody className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField label="Site name"><Input value={site.siteName} onChange={(e) => setSite({ ...site, siteName: e.target.value })} /></FormField>
                    <FormField label="School name"><Input value={site.schoolName} onChange={(e) => setSite({ ...site, schoolName: e.target.value })} /></FormField>
                    <FormField label="Support email"><Input type="email" value={site.supportEmail} onChange={(e) => setSite({ ...site, supportEmail: e.target.value })} /></FormField>
                    <FormField label="Support phone"><Input value={site.supportPhone} onChange={(e) => setSite({ ...site, supportPhone: e.target.value })} /></FormField>
                    <FormField label="WhatsApp"><Input value={site.supportWhatsapp} onChange={(e) => setSite({ ...site, supportWhatsapp: e.target.value })} /></FormField>
                    <FormField label="Contact hours"><Input value={site.contactHours} onChange={(e) => setSite({ ...site, contactHours: e.target.value })} /></FormField>
                    <FormField label="Address"><Input value={site.schoolAddress} onChange={(e) => setSite({ ...site, schoolAddress: e.target.value })} /></FormField>
                    <FormField label="Website"><Input value={site.schoolWebsite} onChange={(e) => setSite({ ...site, schoolWebsite: e.target.value })} /></FormField>
                    <FormField label="Admission URL"><Input value={site.admissionUrl} onChange={(e) => setSite({ ...site, admissionUrl: e.target.value })} /></FormField>
                    <FormField label="Admission label"><Input value={site.admissionLabel} onChange={(e) => setSite({ ...site, admissionLabel: e.target.value })} /></FormField>
                    <FormField label="Featured limit"><Input type="number" value={site.featuredLimit} onChange={(e) => setSite({ ...site, featuredLimit: parseInt(e.target.value, 10) || 6 })} /></FormField>
                  </div>
                  <FormField label="Footer text"><Textarea rows={2} value={site.footerText} onChange={(e) => setSite({ ...site, footerText: e.target.value })} /></FormField>
                  <FormField label="Announcement"><Input value={site.announcement} onChange={(e) => setSite({ ...site, announcement: e.target.value })} placeholder="Optional top banner" /></FormField>
                  <Switch checked={site.registrationOpen} onChange={(e) => setSite({ ...site, registrationOpen: e.target.checked })} label="Registration open" description="Allow new innovators to register" />
                  <Switch
                    checked={site.publicMaintenanceMode}
                    onChange={(e) => setSite({ ...site, publicMaintenanceMode: e.target.checked })}
                    label="Public site maintenance"
                    description="Show a maintenance screen on public pages without affecting the innovator portal"
                  />
                  <Switch
                    checked={site.portalMaintenanceMode}
                    onChange={(e) => setSite({ ...site, portalMaintenanceMode: e.target.checked })}
                    label="Innovator portal maintenance"
                    description="Pause innovator portal access without affecting public pages"
                  />
                  <div className="flex justify-end"><Button loading={savingSite} onClick={saveSite}>Save site settings</Button></div>
                </CardBody>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="backup">
            {backup && (
              <Card>
                <CardBody className="space-y-4">
                  <Switch
                    checked={backup.backup.enabled}
                    onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, enabled: e.target.checked } })}
                    label="Enable scheduled backups"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <FormField label="Frequency">
                      <Select
                        value={backup.backup.frequency}
                        onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, frequency: e.target.value as BackupFrequency } })}
                        options={BACKUP_FREQUENCIES.map((f) => ({ value: f, label: f }))}
                      />
                    </FormField>
                    <FormField label="Hour (0-23)">
                      <Input type="number" min={0} max={23} value={backup.backup.hour} onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, hour: parseInt(e.target.value, 10) || 0 } })} />
                    </FormField>
                    <FormField label="Minute (0-59)">
                      <Input type="number" min={0} max={59} value={backup.backup.minute} onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, minute: parseInt(e.target.value, 10) || 0 } })} />
                    </FormField>
                    <FormField label="Keep last"><Input type="number" min={1} value={backup.backup.keepLast} onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, keepLast: parseInt(e.target.value, 10) || 10 } })} /></FormField>
                  </div>
                  <Switch
                    checked={backup.backup.emailOnCompletion}
                    onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, emailOnCompletion: e.target.checked } })}
                    label="Email on completion"
                  />
                  <FormField label="Email recipients" hint="Comma separated">
                    <Input
                      value={backup.backup.emailRecipients.join(', ')}
                      onChange={(e) => setBackup({ ...backup, backup: { ...backup.backup, emailRecipients: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } })}
                    />
                  </FormField>
                  <div className="flex justify-end"><Button loading={savingBackup} onClick={saveBackup}>Save backup settings</Button></div>
                </CardBody>
              </Card>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}