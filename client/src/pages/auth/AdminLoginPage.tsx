import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { AuthPageLayout } from './AuthPageLayout';
import { getAuthError } from './authErrors';

export default function AdminLoginPage() {
  const { adminLogin, isAdmin, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (status === 'authenticated' && isAdmin) {
      navigate(from || '/admin', { replace: true });
    }
  }, [status, isAdmin, from, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await adminLogin({ email: email.trim(), password });
      navigate(from || '/admin', { replace: true });
    } catch (e) {
      setError(getAuthError(e, 'Unable to sign in'));
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <AuthPageLayout
      title="Admin sign in"
      description="Authorized administrators only."
      footer={<>Innovator? <Link to="/login" className="text-brand-500 hover:underline">Sign in here</Link></>}
    >
      {error && <Alert variant="danger">{error}</Alert>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Email" htmlFor="admin-email" required>
          <Input
            id="admin-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </FormField>
        <FormField label="Password" htmlFor="admin-password" required>
          <Input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </FormField>
        <Button type="submit" fullWidth loading={submitting}>Sign in to admin</Button>
      </form>
    </AuthPageLayout>
  );
}
