import { Link, useLocation } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { useSite } from '@/context/SiteContext';
import { AuthPageLayout } from './AuthPageLayout';

interface PendingPageState {
  registered?: boolean;
  email?: string;
}

export default function PendingApprovalPage() {
  const location = useLocation();
  const { isAuthenticated, logout } = useAuth();
  const { settings } = useSite();
  const pageState = location.state as PendingPageState | null;
  const email = typeof pageState?.email === 'string' ? pageState.email : null;

  const handleSignOut = async () => {
    await logout();
  };

  return (
    <AuthPageLayout
      title="Account awaiting approval"
      description="Your innovator account is not active yet."
      footer={<Link to="/login" className="text-brand-500 hover:underline">Return to sign in</Link>}
    >
      {pageState?.registered ? (
        <Alert variant="success">
          Registration received. Check {email ? <strong>{email}</strong> : 'your email'} for a verification link.
          Your account will be available after administrator approval.
        </Alert>
      ) : (
        <Alert variant="info">
          Your account is waiting for administrator approval. If you have not verified your email, follow the
          verification link we sent. Questions? Contact {settings?.supportEmail || 'the site administrator'}.
        </Alert>
      )}
      {isAuthenticated && (
        <Button variant="outline" fullWidth onClick={handleSignOut}>Sign out</Button>
      )}
    </AuthPageLayout>
  );
}
