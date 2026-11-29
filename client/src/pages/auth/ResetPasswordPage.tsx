import { FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import * as authApi from '@/api/public/auth';
import { AuthPageLayout } from './AuthPageLayout';
import { getAuthError } from './authErrors';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await authApi.resetPassword({ token, newPassword: password });
      setComplete(true);
    } catch (e) {
      setError(getAuthError(e, 'Unable to reset your password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Choose a new password"
      description="Set a new password for your account."
      footer={<Link to="/login" className="text-brand-500 hover:underline">Back to sign in</Link>}
    >
      {complete ? (
        <Alert variant="success">Your password has been updated. You can now sign in.</Alert>
      ) : !token ? (
        <Alert variant="danger">This reset link is missing its token. Request a new link and try again.</Alert>
      ) : (
        <>
          {error && <Alert variant="danger">{error}</Alert>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="New password" htmlFor="new-password" hint="Use at least 8 characters" required>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Confirm new password" htmlFor="confirm-password" required>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </FormField>
            <Button type="submit" fullWidth loading={submitting}>Update password</Button>
          </form>
        </>
      )}
    </AuthPageLayout>
  );
}
