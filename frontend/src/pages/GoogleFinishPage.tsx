import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { AlertToast } from '../components/Toaster';
import { primaryButtonClass } from '../ui';

export function GoogleFinishPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <AuthLayout title="Signing in" subtitle="Please wait while we finish Google sign in.">
        <p className="text-sm text-slate-500">Checking your account...</p>
      </AuthLayout>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthLayout title="Google sign in failed" subtitle="We could not complete Google sign in.">
      <AlertToast type="error" message="Please try again." />
      <a className={`${primaryButtonClass} block w-full`} href="/login">
        Back to sign in
      </a>
    </AuthLayout>
  );
}
