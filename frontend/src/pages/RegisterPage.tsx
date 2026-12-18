import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { GoogleButton } from '../components/GoogleButton';
import { AlertToast } from '../components/Toaster';
import { useAuth } from '../context/AuthContext';
import { LIMITS, isValidEmail, sanitizeText } from '../lib/validation';
import {
  formClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  textLinkClass,
} from '../ui';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < LIMITS.userName.min || trimmedName.length > LIMITS.userName.max) {
      setError(
        `Name must be ${LIMITS.userName.min} to ${LIMITS.userName.max} characters.`,
      );
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setError('Enter a valid email address.');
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
      await register({ name: trimmedName, email: trimmedEmail, password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create account" subtitle="Enter your details to get started.">
      <AlertToast type="error" message={error} />

      <form className={formClass} onSubmit={handleSubmit} noValidate>
        <label className={labelClass}>
          Full name
          <input
            className={inputClass}
            type="text"
            value={name}
            onChange={(event) => setName(sanitizeText(event.target.value, LIMITS.userName.max))}
            placeholder="At least 3 characters"
            autoComplete="name"
            minLength={LIMITS.userName.min}
            maxLength={LIMITS.userName.max}
            required
          />
        </label>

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
            autoComplete="new-password"
            minLength={LIMITS.password.min}
            maxLength={LIMITS.password.max}
            required
          />
        </label>

        <label className={labelClass}>
          Confirm password
          <input
            className={inputClass}
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repeat your password"
            autoComplete="new-password"
            minLength={LIMITS.password.min}
            maxLength={LIMITS.password.max}
            required
          />
        </label>

        <button type="submit" className={primaryButtonClass} disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-[13px] text-slate-500">
        <span className="h-px flex-1 bg-slate-200" />
        or
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <GoogleButton />

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className={textLinkClass}>
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
