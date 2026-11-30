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

export default function LoginPage() {
  const { login, isAdmin, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(from || (isAdmin ? '/admin' : '/portal'), { replace: true });
    } else if (status === 'pending') {
      navigate('/pending-approval', { replace: true });
    }
  }, [status, isAdmin, from, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      const isAdmin = user.role === 'admin' || user.roles?.includes('admin') === true;
      navigate(from || (isAdmin ? '/admin' : '/portal'), { replace: true });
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
      title="Welcome back"
      description="Sign in to continue to your account."
      footer={<>New here? <Link to="/register" className="text-brand-500 hover:underline">Create an account</Link></>}
    >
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
        <FormField label="Password" htmlFor="password" required>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </FormField>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-brand-500 hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" fullWidth loading={submitting}>Sign in</Button>
      </form>
    </AuthPageLayout>
  );
}
