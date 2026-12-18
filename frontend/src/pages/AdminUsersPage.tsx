import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { banUserRequest, getAdminUsersRequest } from '../api/admin';
import { permissionLabel } from '../components/AdminComponents';
import { AlertToast } from '../components/Toaster';
import type { AdminUser } from '../types/admin';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  dangerButtonClass,
  emptyStateClass,
  itemMetaClass,
  pageTitleClass,
  secondaryButtonClass,
  subtitleClass,
} from '../ui';

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await getAdminUsersRequest();
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load users.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      await loadUsers();
      if (active) setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [loadUsers]);

  async function handleBan(user: AdminUser) {
    setBusyKey(`user-${user.id}`);
    setError(null);
    setMessage(null);

    try {
      const data = await banUserRequest(user.email, !user.isBanned);
      setMessage(data.message);
      await loadUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the ban status.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Users</h1>
          <p className={subtitleClass}>View accounts, their permissions and ban status.</p>
        </div>
        <button type="button" className={secondaryButtonClass} onClick={() => void loadUsers()}>
          Refresh
        </button>
      </div>

      <AlertToast type="error" message={error} />
      <AlertToast type="success" message={message} />

      {loading ? (
        <p className={subtitleClass}>Loading...</p>
      ) : users.length === 0 ? (
        <div className={emptyStateClass}>No users found.</div>
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((entry) => {
                const isProtected =
                  entry.permissions.includes('admin') || entry.permissions.includes('role');

                return (
                  <tr key={entry.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-medium break-all text-slate-900">
                      {entry.email}
                    </td>
                    <td className="px-4 py-3">
                      {entry.permissions.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {entry.permissions.map((permission) => (
                            <span key={permission} className={badgeOpenClass}>
                              {permissionLabel(permission)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className={itemMetaClass}>None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={entry.isBanned ? badgeClosedClass : badgeOpenClass}>
                        {entry.isBanned ? 'Banned' : 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {isProtected ? (
                        <span className={itemMetaClass}>Protected</span>
                      ) : (
                        <button
                          type="button"
                          className={entry.isBanned ? secondaryButtonClass : dangerButtonClass}
                          disabled={busyKey === `user-${entry.id}`}
                          onClick={() => void handleBan(entry)}
                        >
                          {busyKey === `user-${entry.id}`
                            ? 'Saving...'
                            : entry.isBanned
                              ? 'Unban'
                              : 'Ban'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
