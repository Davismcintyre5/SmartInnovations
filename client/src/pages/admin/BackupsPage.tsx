import { useEffect, useState } from 'react';
import { Play, Download, Mail, Trash2, Upload, RefreshCw, Settings } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { FormField } from '@/components/ui/FormField';
import { BackupSettingsModal } from '@/components/admin/BackupSettingsModal';
import { useToast } from '@/hooks/useToast';
import { formatDateTime } from '@/utils/formatDate';
import { fileSize } from '@/utils/fileSize';
import * as backupsApi from '@/api/admin/backups';
import type { Backup, PaginationMeta } from '@/types';

export default function BackupsPage() {
  const toast = useToast();
  const [items, setItems] = useState<Backup[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [emailModal, setEmailModal] = useState<Backup | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreWipe, setRestoreWipe] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await backupsApi.listBackups({ page, limit: 20 });
      setItems(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page]);

  const runNow = async () => {
    setRunning(true);
    try {
      await backupsApi.runBackup({});
      toast.success('Backup started');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setRunning(false);
    }
  };

  const handleDownload = async (b: Backup) => {
    try {
      const blob = await backupsApi.downloadBackup(b.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = b.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Download failed');
    }
  };

  const handleEmail = async () => {
    if (!emailModal || !emailInput.trim()) return;
    const recipients = emailInput.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      await backupsApi.emailBackup(emailModal.id, recipients);
      toast.success('Email sent');
      setEmailModal(null);
      setEmailInput('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleDelete = async (b: Backup) => {
    if (!confirm(`Delete "${b.filename}"?`)) return;
    try {
      await backupsApi.deleteBackup(b.id);
      toast.success('Deleted');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleRestore = async () => {
    if (!restoreFile) return;
    setRestoring(true);
    try {
      const res = await backupsApi.restoreBackup(restoreFile, restoreWipe);
      const total = Object.values(res.report).reduce(
        (s, r) => s + r.inserted + r.replaced,
        0
      );
      toast.success(`Restored ${total} records`);
      setRestoreOpen(false);
      setRestoreFile(null);
      setRestoreWipe(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Restore failed');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Backups</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSettingsOpen(true)}
            aria-label="Auto-backup settings"
          >
            <Settings size={16} />
          </Button>
          <Button variant="outline" onClick={() => setRestoreOpen(true)}>
            <Upload size={16} /> Restore
          </Button>
          <Button onClick={runNow} loading={running}>
            <Play size={16} /> Run backup now
          </Button>
          <Button variant="ghost" size="icon" onClick={load} aria-label="Refresh">
            <RefreshCw size={16} />
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No backups yet"
              description="Run a backup or enable auto-backup from the settings icon"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">Filename</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Size</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {items.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 text-gray-900 dark:text-gray-100">{b.filename}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {fileSize(b.sizeBytes)}
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                        {formatDateTime(b.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {b.status === 'completed' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDownload(b)}
                                aria-label="Download"
                              >
                                <Download size={14} />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEmailModal(b);
                                  setEmailInput(b.emailedTo.join(', '));
                                }}
                                aria-label="Email"
                              >
                                <Mail size={14} />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(b)}
                            aria-label="Delete"
                          >
                            <Trash2 size={14} className="text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {meta && <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />}

      <Modal open={!!emailModal} onClose={() => setEmailModal(null)}>
        <ModalHeader title="Email backup" onClose={() => setEmailModal(null)} />
        <ModalBody>
          <FormField label="Recipients" hint="Comma separated" required>
            <Input
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="admin@rvnp.ac.ke"
            />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setEmailModal(null)}>
            Cancel
          </Button>
          <Button onClick={handleEmail} disabled={!emailInput.trim()}>
            Send
          </Button>
        </ModalFooter>
      </Modal>

      <Modal open={restoreOpen} onClose={() => setRestoreOpen(false)}>
        <ModalHeader title="Restore from JSON" onClose={() => setRestoreOpen(false)} />
        <ModalBody className="space-y-3">
          <FormField label="JSON file" required>
            <input
              type="file"
              accept="application/json"
              onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-brand-500 file:px-3 file:py-2 file:text-white"
            />
          </FormField>
          <Switch
            checked={restoreWipe}
            onChange={(e) => setRestoreWipe(e.target.checked)}
            label="Wipe collections first"
            description="Delete existing data before restoring. Dangerous."
          />
          <Alert variant="warning">
            Restore will upsert records. Enable wipe only if you intend to reset collections.
          </Alert>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setRestoreOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleRestore}
            loading={restoring}
            disabled={!restoreFile}
            variant="danger"
          >
            Restore
          </Button>
        </ModalFooter>
      </Modal>

      <BackupSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={load}
      />
    </div>
  );
}