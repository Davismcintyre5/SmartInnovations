import { useState, type FormEvent } from 'react';
import { MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalBody, ModalFooter, ModalHeader } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import * as collaborationsApi from '@/api/innovator/collaborations';
import * as publicCollaborationsApi from '@/api/public/collaborations';

interface ContactOwnerButtonProps {
  ownerId: string;
  ownerName: string;
  innovationId: string;
  innovationTitle: string;
  allowRequests: boolean;
}

export function ContactOwnerButton({
  ownerId,
  ownerName,
  innovationId,
  innovationTitle,
  allowRequests,
}: ContactOwnerButtonProps) {
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const isOwner = user?.id === ownerId;

  const openContactForm = () => {
    setOpen(true);
  };

  const sendRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    if (!isAuthenticated && (!trimmedName || !trimmedEmail)) {
      toast.error('Enter your name and email address');
      return;
    }
    if (!trimmedMessage) {
      toast.error('Write a short message before sending');
      return;
    }

    setSending(true);
    try {
      if (isAuthenticated) {
        await collaborationsApi.create({ innovationId, message: trimmedMessage });
      } else {
        await publicCollaborationsApi.contactOwner({
          innovationId,
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
        });
      }
      toast.success(`Your message was sent to ${ownerName}`);
      setName('');
      setEmail('');
      setMessage('');
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to contact the owner');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button
        fullWidth
        variant="outline"
        disabled={isOwner || !allowRequests}
        onClick={openContactForm}
      >
        <MessageSquare size={16} />
        {isOwner ? 'Your innovation' : allowRequests ? 'Contact owner' : 'Not accepting requests'}
      </Button>
      <Modal open={open} onClose={() => { if (!sending) setOpen(false); }} disableClose={sending}>
        <ModalHeader
          title={`Contact ${ownerName}`}
          onClose={() => { if (!sending) setOpen(false); }}
        />
        <form onSubmit={(event) => void sendRequest(event)}>
          <ModalBody>
            <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
              Send a message about “{innovationTitle}”. The owner will be notified and can reply to you.
            </p>
            {!isAuthenticated && (
              <>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="contact-name">
                  Your name
                </label>
                <Input
                  id="contact-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
                <label className="mb-1 mt-3 block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="contact-email">
                  Your email
                </label>
                <Input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  autoComplete="email"
                  required
                />
                <p className="mt-1 mb-3 text-xs text-gray-500 dark:text-gray-400">
                  Your email will be shared with the owner so they can reply.
                </p>
              </>
            )}
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={5}
              maxLength={1000}
              required
              placeholder="Introduce yourself and explain how you would like to connect."
            />
          </ModalBody>
          <ModalFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={sending}
            >
              Cancel
            </Button>
            <Button type="submit" loading={sending} disabled={!message.trim()}>
              Send message
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}
