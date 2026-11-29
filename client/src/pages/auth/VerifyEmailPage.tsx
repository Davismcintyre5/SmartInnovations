import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import * as authApi from '@/api/public/auth';
import { AuthPageLayout } from './AuthPageLayout';
import { getAuthError } from './authErrors';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const verification = useRef<{ token: string; promise: Promise<void> } | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(token ? 'loading' : 'error');
  const [error, setError] = useState(token ? null : 'This verification link is missing its token.');

  useEffect(() => {
    if (!token) return;
    let active = true;

    if (!verification.current || verification.current.token !== token) {
      verification.current = {
        token,
        promise: authApi.verifyEmail({ token }).then(() => undefined),
      };
    }

    verification.current.promise
      .then(() => {
        if (active) setStatus('success');
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(getAuthError(e, 'Unable to verify your email'));
        setStatus('error');
      });

    return () => { active = false; };
  }, [token]);

  return (
    <AuthPageLayout
      title="Verify your email"
      description="Confirming the email address associated with your account."
      footer={<Link to="/login" className="text-brand-500 hover:underline">Continue to sign in</Link>}
    >
      {status === 'loading' ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : status === 'success' ? (
        <Alert variant="success">Your email has been verified.</Alert>
      ) : (
        <Alert variant="danger">{error}</Alert>
      )}
    </AuthPageLayout>
  );
}
