import { useEffect, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { getLegalDoc } from '@/api/public/legal';
import { formatDate } from '@/utils/formatDate';
import type { LegalDocument } from '@/types';

interface LegalModalProps {
  slug: string | null;
  onClose: () => void;
}

export function LegalModal({ slug, onClose }: LegalModalProps) {
  const [document, setDocument] = useState<LegalDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setDocument(null);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setDocument(null);
    setError(null);
    getLegalDoc(slug)
      .then((result) => {
        if (!result || !Array.isArray(result.sections)) throw new Error('Unexpected legal document response');
        if (active) setDocument(result);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load legal document');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [slug]);

  return (
    <Modal open={!!slug} onClose={onClose} size="lg">
      <ModalHeader title={document?.title || 'Legal document'} onClose={onClose} />
      <ModalBody>
        {loading && <div className="flex justify-center py-10"><Spinner /></div>}
        {error && <Alert variant="danger">{error}</Alert>}
        {document && (
          <article className="space-y-5">
            {document.summary && (
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">{document.summary}</p>
            )}
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Version {document.version}
              {document.lastUpdated ? ` · Updated ${formatDate(document.lastUpdated)}` : ''}
            </p>
            {document.sections.map((section, index) => (
              <section key={`${section.heading}-${index}`} className="space-y-2">
                <h3 className="font-semibold text-gray-900 dark:text-gray-100">{section.heading}</h3>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {section.body}
                </p>
              </section>
            ))}
          </article>
        )}
      </ModalBody>
      <ModalFooter>
        <Button variant="outline" onClick={onClose}>Close</Button>
      </ModalFooter>
    </Modal>
  );
}
