import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { useSite } from '@/context/SiteContext';
import { AuthPageLayout } from './AuthPageLayout';
import { getAuthError } from './authErrors';

export default function RegisterPage() {
  const { register } = useAuth();
  const { settings, loading: settingsLoading, error: settingsError } = useSite();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      navigate('/pending-approval', {
        replace: true,
        state: { registered: true, email: email.trim() },
      });
    } catch (e) {
      setError(getAuthError(e, 'Unable to create your account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout
      title="Create your account"
      description="Join the innovation community."
      footer={<>Already registered? <Link to="/login" className="text-brand-500 hover:underline">Sign in</Link></>}
    >
      {settingsLoading ? (
        <div className="flex justify-center py-4"><Spinner /></div>
      ) : settingsError ? (
        <Alert variant="danger">{settingsError}</Alert>
      ) : !settings?.registrationOpen ? (
        <Alert variant="warning">
          Registration is currently closed. Please check back later or sign in to your account.
        </Alert>
      ) : (
        <>
          {error && <Alert variant="danger">{error}</Alert>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Full name" htmlFor="full-name" required>
              <Input
                id="full-name"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Email" htmlFor="register-email" required>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Phone (optional)" htmlFor="phone">
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </FormField>
            <FormField label="Password" htmlFor="register-password" hint="Use at least 8 characters" required>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </FormField>
            <FormField label="Confirm password" htmlFor="confirm-password" required>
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
            <Button type="submit" fullWidth loading={submitting}>Create account</Button>
          </form>
        </>
      )}
    </AuthPageLayout>
  );
}
