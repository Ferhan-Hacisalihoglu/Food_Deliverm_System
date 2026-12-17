import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';
import { LIMITS } from '../lib/validation';
import {
  errorAlertClass,
  formClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  textLinkClass,
} from '../ui';

export function ResetPasswordPage() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!token) {
      setError('Reset token is missing from the link.');
      return;
    }

    if (password.length < LIMITS.password.min || password.length > LIMITS.password.max) {
      setError(`Password must be ${LIMITS.password.min} to ${LIMITS.password.max} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(token, password);
      navigate('/login', {
        replace: true,
        state: { notice: 'Password reset successful. You can sign in now.' },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Reset password" subtitle="Choose a new password for your account.">
      {!token && (
        <div className={errorAlertClass}>
          This reset link is invalid.{' '}
          <Link to="/forgot-password" className={textLinkClass}>
            Request a new one.
          </Link>
        </div>
      )}
      {error && <div className={errorAlertClass}>{error}</div>}

      <form className={formClass} onSubmit={handleSubmit} noValidate>
        <label className={labelClass}>
          New password
          <input
            className={inputClass}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            minLength={LIMITS.password.min}
            maxLength={LIMITS.password.max}
            required
          />
        </label>

        <label className={labelClass}>
          Confirm new password
          <input
            className={inputClass}
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repeat your new password"
            autoComplete="new-password"
            minLength={LIMITS.password.min}
            maxLength={LIMITS.password.max}
            required
          />
        </label>

        <button type="submit" className={primaryButtonClass} disabled={submitting || !token}>
          {submitting ? 'Resetting...' : 'Reset password'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        <Link to="/login" className={textLinkClass}>
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
