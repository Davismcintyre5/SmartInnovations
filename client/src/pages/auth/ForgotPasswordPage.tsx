import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import * as authApi from '@/api/public/auth';
import { AuthPageLayout } from './AuthPageLayout';
import { getAuthError } from './authErrors';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setSent(true);
    } catch (e) {
      setError(getAuthError(e, 'Unable to request a password reset'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Reset your password"
      description="Enter your email and we’ll send a reset link if an account matches."
      footer={<Link to="/login" className="text-brand-500 hover:underline">Back to sign in</Link>}
    >
      {sent ? (
        <Alert variant="success">
          If that email exists, a password reset link has been sent.
        </Alert>
      ) : (
        <>
          {error && <Alert variant="danger">{error}</Alert>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Email" htmlFor="email" required>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </FormField>
            <Button type="submit" fullWidth loading={submitting}>Send reset link</Button>
          </form>
        </>
      )}
    </AuthPageLayout>
  );
}
