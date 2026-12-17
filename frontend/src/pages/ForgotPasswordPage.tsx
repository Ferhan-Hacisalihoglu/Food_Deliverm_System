import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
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

export function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setResetUrl(null);

    const trimmedEmail = email.trim();

    if (!isValidEmail(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    setSubmitting(true);

    try {
      const data = await forgotPassword(trimmedEmail);
      setMessage(data.message);
      setResetUrl(data.resetUrl ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your email to get a reset link.">
      {message && <div className={successAlertClass}>{message}</div>}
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

        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Sending...' : 'Send reset link'}
        </button>
      </form>

      {resetUrl && (
        <p className="mt-5 text-center text-sm text-slate-500">
          For development:{' '}
          <a href={resetUrl} className={textLinkClass}>
            Open reset link
          </a>
        </p>
      )}

      <p className="mt-5 text-center text-sm text-slate-500">
        <Link to="/login" className={textLinkClass}>
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
