import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertToast } from '../components/Toaster';
import {
  cardClass,
  pageTitleClass,
  secondaryButtonClass,
} from '../ui';

export function MePage() {
  const { user, refreshUser, logout } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRefresh() {
    setMessage(null);
    setError(null);

    try {
      await refreshUser();
      setMessage('User info updated.');
    } catch {
      setError('Could not load user info.');
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className={`${cardClass} p-6 sm:p-8`}>
        <h1 className={`${pageTitleClass} mb-1`}>My account</h1>
        <p className="mb-6 text-sm text-slate-500">Your personal details.</p>

        <dl className="mb-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2.5">
            <dt className="text-sm text-slate-500">Email</dt>
            <dd className="text-right text-sm font-semibold break-words text-slate-900">
              {user?.email}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2.5">
            <dt className="text-sm text-slate-500">Permissions</dt>
            <dd className="text-right text-sm font-semibold break-words text-slate-900">
              {user?.permissions?.length ? user.permissions.join(', ') : 'None'}
            </dd>
          </div>
        </dl>

        <AlertToast type="success" message={message} />
        <AlertToast type="error" message={error} />

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className={`${secondaryButtonClass} flex-1`}
            onClick={() => void handleRefresh()}
          >
            Refresh user info
          </button>
          <button
            type="button"
            className={`${secondaryButtonClass} flex-1`}
            onClick={() => void logout()}
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
