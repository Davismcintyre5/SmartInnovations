import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X, Ban, RefreshCw } from 'lucide-react';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { Select } from '@/components/ui/Select';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { useToast } from '@/hooks/useToast';
import { formatDate, formatDateTime } from '@/utils/formatDate';
import { USER_ROLES } from '@/utils/constants';
import * as usersApi from '@/api/admin/users';
import type { User, UserSettings, UserRole } from '@/types';

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await usersApi.getUser(id);
      setUser(res.user);
      setSettings(res.settings);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const doAction = async (fn: () => Promise<unknown>, success: string) => {
    setActing(true);
    try {
      await fn();
      toast.success(success);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    if (!user || !rejectReason.trim()) return;
    await doAction(() => usersApi.rejectUser(user.id, rejectReason.trim()), 'User rejected');
    setRejectOpen(false);
    setRejectReason('');
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!user) return null;

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={() => navigate('/admin/users')}>
        <ArrowLeft size={16} /> Back to users
      </Button>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Profile</CardTitle>
            <StatusBadge status={user.status} />
          </CardHeader>
          <CardBody>
            <div className="flex items-start gap-4">
              <Avatar src={user.avatarUrl} name={user.fullName} size="xl" />
              <div className="flex-1 space-y-2">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{user.fullName}</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge>
                    {user.roles?.includes('admin') && user.roles.includes('innovator') ? 'Innovator + admin' : user.role}
                  </Badge>
                  {user.field && <Badge variant="info">{user.field.name}</Badge>}
                  {user.emailVerified ? <Badge variant="success">Email verified</Badge> : <Badge variant="warning">Email unverified</Badge>}
                </div>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="User ID" value={user.id} />
              <Field label="Profession" value={user.profession || '—'} />
              <Field label="Skills" value={user.skills.length ? user.skills.join(', ') : '—'} />
              <Field label="Location" value={user.location || '—'} />
              <Field label="Phone" value={user.phone || '—'} />
              <Field label="WhatsApp" value={user.whatsapp || '—'} />
              <Field label="LinkedIn" value={user.linkedinUrl || '—'} />
              <Field label="Portfolio" value={user.portfolioUrl || '—'} />
              <Field
                label="Role"
                value={user.roles?.includes('admin') && user.roles.includes('innovator') ? 'Innovator + admin' : user.role}
              />
              <Field label="Email verification" value={user.emailVerifiedAt ? formatDateTime(user.emailVerifiedAt) : (user.emailVerified ? 'Verified' : 'Not verified')} />
              <Field label="Approved by" value={user.approvedBy || '—'} />
              <Field label="Approved at" value={user.approvedAt ? formatDateTime(user.approvedAt) : '—'} />
              <Field label="Joined" value={formatDate(user.createdAt)} />
              <Field label="Updated" value={formatDateTime(user.updatedAt)} />
              <Field label="Last login" value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : '—'} />
            </dl>

            {user.bio && (
              <div className="mt-6">
                <p className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">Bio</p>
                <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{user.bio}</p>
              </div>
            )}

            {user.rejectionReason && (
              <Alert variant="danger" title="Rejection reason" >{user.rejectionReason}</Alert>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
            <CardBody className="space-y-2">
              {user.status === 'pending' && (
                <>
                  <Button fullWidth loading={acting} onClick={() => doAction(() => usersApi.approveUser(user.id), 'User approved')}>
                    <Check size={16} /> Approve
                  </Button>
                  <Button fullWidth variant="danger" loading={acting} onClick={() => setRejectOpen(true)}>
                    <X size={16} /> Reject
                  </Button>
                </>
              )}
              {user.status === 'active' && user.role !== 'admin' && (
                <Button fullWidth variant="outline" loading={acting} onClick={() => doAction(() => usersApi.inactivateUser(user.id), 'User deactivated')}>
                  <Ban size={16} /> Deactivate
                </Button>
              )}
              {user.status === 'inactive' && (
                <Button fullWidth variant="outline" loading={acting} onClick={() => doAction(() => usersApi.reactivateUser(user.id), 'User reactivated')}>
                  <RefreshCw size={16} /> Reactivate
                </Button>
              )}
              <FormField label="Change role">
                <Select
                  value={user.role}
                  onChange={(e) => doAction(() => usersApi.changeUserRole(user.id, e.target.value as UserRole), 'Role updated')}
                  options={USER_ROLES.map((r) => ({ value: r, label: r }))}
                />
              </FormField>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Settings</CardTitle></CardHeader>
            <CardBody className="text-sm space-y-2">
              <Row label="Show contact" value={settings ? (settings.showContact ? 'Yes' : 'No') : '—'} />
              <Row label="Show email" value={settings ? (settings.showEmail ? 'Yes' : 'No') : '—'} />
              <Row label="Allow collaboration" value={settings ? (settings.allowCollaborationRequests ? 'Yes' : 'No') : '—'} />
              <Row label="Default field" value={settings?.defaultField ?? '—'} />
              <Row label="Default stage" value={settings?.defaultStage ?? '—'} />
              <Row label="Email notifications" value={settings ? (settings.notifyEmail ? 'Yes' : 'No') : '—'} />
              <Row label="SMS notifications" value={settings ? (settings.notifySms ? 'Yes' : 'No') : '—'} />
              <Row label="In-app notifications" value={settings ? (settings.notifyInapp ? 'Yes' : 'No') : '—'} />
              <Row label="Collaboration notifications" value={settings ? (settings.notifyCollaboration ? 'Yes' : 'No') : '—'} />
              <Row label="Comment notifications" value={settings ? (settings.notifyComments ? 'Yes' : 'No') : '—'} />
              <Row label="Profile visibility" value={settings?.profileVisibility ?? '—'} />
              <Row label="Language" value={settings?.language?.toUpperCase() ?? '—'} />
              <Row label="Settings created" value={settings?.createdAt ? formatDateTime(settings.createdAt) : '—'} />
              <Row label="Settings updated" value={settings?.updatedAt ? formatDateTime(settings.updatedAt) : '—'} />
            </CardBody>
          </Card>
        </div>
      </div>

      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)}>
        <ModalHeader title="Reject user" onClose={() => setRejectOpen(false)} />
        <ModalBody>
          <FormField label="Reason" required>
            <Textarea rows={4} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} maxLength={500} showCount />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setRejectOpen(false)}>Cancel</Button>
          <Button variant="danger" loading={acting} onClick={handleReject} disabled={!rejectReason.trim()}>Reject</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100">{value}</dd>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-gray-900 dark:text-gray-100 capitalize">{value}</span>
    </div>
  );
}