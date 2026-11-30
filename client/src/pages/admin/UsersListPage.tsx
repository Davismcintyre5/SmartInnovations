import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Check, X, Ban, RefreshCw, Eye, Trash2 } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ModalHeader, ModalBody, ModalFooter } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { useToast } from '@/hooks/useToast';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { useQueryState } from '@/hooks/useQueryState';
import { formatDate } from '@/utils/formatDate';
import { USER_STATUSES, USER_STATUS_LABELS } from '@/utils/constants';
import * as usersApi from '@/api/admin/users';
import type { User, UserStatus, PaginationMeta } from '@/types';

export default function UsersListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [status, setStatus] = useQueryState('status');
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 300);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<User | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [deleteModal, setDeleteModal] = useState<User | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await usersApi.listUsers({
        page, limit: 20,
        status: (status as UserStatus) || undefined,
        q: debouncedQ || undefined,
      });
      setUsers(res.items);
      setMeta(res.meta);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedQ]);

  useEffect(() => { load(); }, [load]);

  const action = async (fn: () => Promise<unknown>, id: string, success: string) => {
    setActing(id);
    try {
      await fn();
      toast.success(success);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action failed');
    } finally {
      setActing(null);
    }
  };

  const handleReject = async () => {
    if (!rejectModal || !rejectReason.trim()) return;
    setActing(rejectModal.id);
    try {
      await usersApi.rejectUser(rejectModal.id, rejectReason.trim());
      toast.success('User rejected');
      setRejectModal(null);
      setRejectReason('');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setActing(null);
    }
  };

  const closeDeleteModal = () => {
    if (deleteModal && acting === deleteModal.id) return;
    setDeleteModal(null);
    setConfirmDeleteAll(false);
    setDeleteConfirmation('');
  };

  const handleDelete = async (mode: 'keep-content' | 'delete-all') => {
    if (!deleteModal || (mode === 'delete-all' && deleteConfirmation !== 'DELETE')) return;
    setActing(deleteModal.id);
    try {
      const result = await usersApi.deleteUser(deleteModal.id, mode);
      toast.success(mode === 'keep-content' ? 'User anonymized; content preserved' : 'User and related data deleted');
      if (result.mediaCleanupFailures > 0) {
        toast.info(`${result.mediaCleanupFailures} uploaded file(s) could not be removed from storage`);
      }
      setDeleteModal(null);
      setConfirmDeleteAll(false);
      setDeleteConfirmation('');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete user');
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Users</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search name or email"
            leftIcon={<Search size={16} />}
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            className="w-64"
          />
          <Select
            value={status || ''}
            onChange={(e) => { setStatus((e.target.value as UserStatus) || null); setPage(1); }}
            options={[
              { value: '', label: 'All statuses' },
              ...USER_STATUSES.map((s) => ({ value: s, label: USER_STATUS_LABELS[s] })),
            ]}
            className="w-40"
          />
          <Button variant="ghost" size="icon" onClick={load} aria-label="Refresh"><RefreshCw size={16} /></Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : users.length === 0 ? (
            <EmptyState title="No users found" description="Try adjusting your filters" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-200 dark:border-gray-800">
                  <tr className="text-left text-xs uppercase text-gray-500 dark:text-gray-400">
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-4 py-3">
                        <button onClick={() => navigate(`/admin/users/${u.id}`)} className="flex items-center gap-2 text-left">
                          <Avatar src={u.avatarUrl} name={u.fullName} size="sm" />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">{u.fullName}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{u.email}</p>
                          </div>
                        </button>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                      <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-300">
                        {u.roles?.includes('admin') && u.roles.includes('innovator') ? 'Innovator + admin' : u.role}
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => navigate(`/admin/users/${u.id}`)}
                            aria-label={`View ${u.fullName}`}
                          >
                            <Eye size={16} />
                          </Button>
                          {u.status === 'pending' && (
                            <>
                              <Button variant="ghost" size="icon" disabled={acting === u.id} onClick={() => action(() => usersApi.approveUser(u.id), u.id, 'User approved')} aria-label="Approve">
                                <Check size={16} className="text-emerald-500" />
                              </Button>
                              <Button variant="ghost" size="icon" disabled={acting === u.id} onClick={() => setRejectModal(u)} aria-label="Reject">
                                <X size={16} className="text-red-500" />
                              </Button>
                            </>
                          )}
                          {u.status === 'active' && u.role !== 'admin' && (
                            <Button variant="ghost" size="icon" disabled={acting === u.id} onClick={() => action(() => usersApi.inactivateUser(u.id), u.id, 'User deactivated')} aria-label="Deactivate">
                              <Ban size={16} className="text-red-500" />
                            </Button>
                          )}
                          {u.status === 'inactive' && (
                            <Button variant="ghost" size="icon" disabled={acting === u.id} onClick={() => action(() => usersApi.reactivateUser(u.id), u.id, 'User reactivated')} aria-label="Reactivate">
                              <RefreshCw size={16} className="text-emerald-500" />
                            </Button>
                          )}
                          {currentUser && u.id !== currentUser.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={acting === u.id}
                              onClick={() => setDeleteModal(u)}
                              aria-label={`Delete ${u.fullName}`}
                            >
                              <Trash2 size={16} className="text-red-500" />
                            </Button>
                          )}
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

      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)}>
        <ModalHeader title="Reject user" onClose={() => setRejectModal(null)} />
        <ModalBody>
          <FormField label="Reason" required>
            <Textarea
              rows={4}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              maxLength={500}
              showCount
              placeholder="Reason will be sent to the user"
            />
          </FormField>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setRejectModal(null)}>Cancel</Button>
          <Button variant="danger" loading={!!acting} onClick={handleReject} disabled={!rejectReason.trim()}>Reject</Button>
        </ModalFooter>
      </Modal>

      <Modal
        open={!!deleteModal}
        onClose={closeDeleteModal}
        size="lg"
        disableClose={!!deleteModal && acting === deleteModal.id}
      >
        <ModalHeader
          title={confirmDeleteAll ? 'Confirm permanent deletion' : 'Delete user'}
          onClose={closeDeleteModal}
        />
        <ModalBody>
          {deleteModal && (
            <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
              <p>
                <span className="font-medium">{deleteModal.fullName}</span>
                {' '}({deleteModal.email})
              </p>
              {confirmDeleteAll ? (
                <>
                  <p>
                    This permanently deletes the account, its innovations and ideas, related comments,
                    conversations, messages, collaboration requests, and account data. System backups
                    are retained without this user&apos;s attribution. This cannot be undone.
                  </p>
                  <FormField label="Type DELETE to confirm">
                    <Input
                      value={deleteConfirmation}
                      onChange={(e) => setDeleteConfirmation(e.target.value)}
                      autoComplete="off"
                    />
                  </FormField>
                </>
              ) : (
                <p>
                  Choose whether to keep this user&apos;s authored content. Anonymizing removes personal
                  account details and access while preserving innovations, ideas, and their references.
                  Permanent deletion removes the account and related application data.
                </p>
              )}
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <div className="flex w-full flex-wrap justify-end gap-2">
            {confirmDeleteAll ? (
              <>
                <Button
                  variant="ghost"
                  disabled={!!deleteModal && acting === deleteModal.id}
                  onClick={() => { setConfirmDeleteAll(false); setDeleteConfirmation(''); }}
                >
                  Back
                </Button>
                <Button
                  variant="danger"
                  loading={!!deleteModal && acting === deleteModal.id}
                  disabled={deleteConfirmation !== 'DELETE'}
                  onClick={() => handleDelete('delete-all')}
                >
                  Delete account and all data
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  disabled={!!deleteModal && acting === deleteModal.id}
                  onClick={closeDeleteModal}
                >
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  loading={!!deleteModal && acting === deleteModal.id}
                  disabled={!!deleteModal && acting === deleteModal.id}
                  onClick={() => handleDelete('keep-content')}
                >
                  Anonymize, keep content
                </Button>
                <Button
                  variant="danger"
                  disabled={!!deleteModal && acting === deleteModal.id}
                  onClick={() => setConfirmDeleteAll(true)}
                >
                  Delete all related data
                </Button>
              </>
            )}
          </div>
        </ModalFooter>
      </Modal>
    </div>
  );
}