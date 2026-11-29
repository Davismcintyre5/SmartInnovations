import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import { Alert } from '@/components/ui/Alert';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/hooks/useToast';
import { formatDate } from '@/utils/formatDate';
import * as legalApi from '@/api/admin/legal';
import type { LegalDocument } from '@/types';

export default function LegalListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState<LegalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setItems(await legalApi.listLegal()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Failed'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleRemove = async (doc: LegalDocument) => {
    if (!confirm(`Deactivate "${doc.title}"?`)) return;
    try {
      await legalApi.removeLegal(doc.id);
      toast.success('Deactivated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  const handleReactivate = async (doc: LegalDocument) => {
    try {
      await legalApi.reactivateLegal(doc.id);
      toast.success('Reactivated');
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Legal documents</h1>
        <Button onClick={() => navigate('/admin/legal/new')}><Plus size={16} /> New document</Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardBody className="p-0">
          {loading ? <div className="flex justify-center py-12"><Spinner /></div> :
            items.length === 0 ? <EmptyState title="No legal documents" /> : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                {items.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 dark:text-gray-100">{doc.title}</span>
                        {!doc.isActive && <Badge variant="danger">Inactive</Badge>}
                        <Badge variant="outline">v{doc.version}</Badge>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{doc.slug} · updated {formatDate(doc.lastUpdated)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/legal/${doc.id}`)} aria-label="Edit"><Pencil size={14} /></Button>
                      {doc.isActive ? (
                        <Button variant="ghost" size="icon" onClick={() => handleRemove(doc)} aria-label="Deactivate"><Trash2 size={14} className="text-red-500" /></Button>
                      ) : (
                        <Button variant="ghost" size="icon" onClick={() => handleReactivate(doc)} aria-label="Reactivate"><RefreshCw size={14} className="text-emerald-500" /></Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
        </CardBody>
      </Card>
    </div>
  );
}