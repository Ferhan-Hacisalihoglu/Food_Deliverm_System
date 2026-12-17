import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { GoogleButton } from '../components/GoogleButton';
import { useAuth } from '../context/AuthContext';
import { LIMITS, isValidEmail, sanitizeText } from '../lib/validation';
import {
  errorAlertClass,
  formClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  successAlertClass,
  textLinkClass,
} from '../ui';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [searchParams] = useSearchParams();
  const googleError = searchParams.get('googleError');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(googleError);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();

    if (!isValidEmail(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    if (password.length < LIMITS.password.min || password.length > LIMITS.password.max) {
      setError(`Password must be ${LIMITS.password.min} to ${LIMITS.password.max} characters.`);
      return;
    }

    setSubmitting(true);

    try {
      await login({ email: trimmedEmail, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Sign in" subtitle="Welcome back. Enter your account details.">
      {notice && <div className={successAlertClass}>{notice}</div>}
      {error && <div className={errorAlertClass}>{error}</div>}

      <form className={formClass} onSubmit={handleSubmit} noValidate>
        <label className={labelClass}>
          Email
          <input
            className={inputClass}
            type="email"
            value={email}
            onChange={(event) => setEmail(sanitizeText(event.target.value, LIMITS.email))}
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={LIMITS.email}
            required
          />
        </label>

        <label className={labelClass}>
          Password
          <input
            className={inputClass}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 6 characters"
            autoComplete="current-password"
            minLength={LIMITS.password.min}
            maxLength={LIMITS.password.max}
            required
          />
        </label>

        <div className="flex justify-end text-sm">
          <Link to="/forgot-password" className={textLinkClass}>
            Forgot password?
          </Link>
        </div>

        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[13px] text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <GoogleButton />

      <p className="mt-5 text-center text-sm text-slate-500">
        New here?{' '}
        <Link to="/register" className={textLinkClass}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
