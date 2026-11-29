import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Shield, Mail, Lock } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Alert } from '@/components/ui/Alert';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/context/AuthContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminLogin, isAdmin, status } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === 'authenticated' && isAdmin) {
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || '/admin', { replace: true });
    }
  }, [status, isAdmin, navigate, location.state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email and password are required');
      return;
    }
    setSubmitting(true);
    try {
      await adminLogin({ email: email.trim(), password });
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from || '/admin', { replace: true });
    } catch (err: any) {
      const message = err?.response?.data?.message ?? err?.message ?? 'Login failed';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 dark:bg-gray-950">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3">
          <Logo size="lg" href={null} />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
            <Shield size={12} /> Admin access
          </div>
        </div>

        <Card>
          <CardBody className="space-y-5">
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Sign in to admin panel</h1>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Authorized administrators only
              </p>
            </div>

            {error && <Alert variant="danger">{error}</Alert>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" required>Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail size={16} />}
                  placeholder="admin@rvnp.ac.ke"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" required>Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  leftIcon={<Lock size={16} />}
                  placeholder="••••••••"
                  required
                />
              </div>

              <Button type="submit" fullWidth loading={submitting}>
                Sign in to admin
              </Button>
            </form>

            <div className="text-center text-xs text-gray-500 dark:text-gray-400">
              Innovator?{' '}
              <Link to="/login" className="text-brand-500 hover:underline">
                Sign in here
              </Link>
            </div>
          </CardBody>
        </Card>

        <p className="text-center text-xs text-gray-400 dark:text-gray-500">
          <Link to="/" className="hover:underline">Back to site</Link>
        </p>
      </div>
    </div>
  );
}