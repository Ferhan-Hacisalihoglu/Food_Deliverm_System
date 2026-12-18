import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  addRoleRequest,
  getRolesRequest,
  removeRoleRequest,
  updateRoleRequest,
  type RoleOption,
} from '../api/roles';
import { PermissionCheckboxes, RoleCard, RoleEditor } from '../components/AdminComponents';
import { AlertToast } from '../components/Toaster';
import {
  cardClass,
  emptyStateClass,
  formClass,
  formLabelClass,
  inputClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
} from '../ui';

export function AdminRolesPage() {
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDescription, setNewRoleDescription] = useState('');
  const [newRolePermissions, setNewRolePermissions] = useState<string[]>(['user']);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState<RoleOption | null>(null);

  const loadRoles = useCallback(async () => {
    try {
      const data = await getRolesRequest();
      setRoles(data.roles);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load roles.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      await loadRoles();
      if (active) setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [loadRoles]);

  async function handleCreateRole() {
    setRoleError(null);
    setError(null);
    setMessage(null);

    const name = newRoleName.trim();

    if (!name) {
      setRoleError('Role name is required.');
      return;
    }

    setBusyKey('role-new');

    try {
      await addRoleRequest({
        name,
        description: newRoleDescription.trim(),
        permissions: newRolePermissions,
      });
      setMessage('Role created.');
      setNewRoleName('');
      setNewRoleDescription('');
      setNewRolePermissions(['user']);
      await loadRoles();
    } catch (err) {
      setRoleError(err instanceof ApiError ? err.message : 'Could not create the role.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveRole(
    roleId: string,
    input: { name?: string; description?: string; permissions: string[] },
  ) {
    setBusyKey(`role-${roleId}`);
    setError(null);
    setMessage(null);

    try {
      const data = await updateRoleRequest(roleId, input);
      setMessage(data.message);
      setEditingRole(null);
      await loadRoles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the role.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveRole(role: RoleOption) {
    setBusyKey(`role-${role._id}`);
    setError(null);
    setMessage(null);

    try {
      await removeRoleRequest(role._id);
      setMessage('Role removed.');
      await loadRoles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove the role.');
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Roles</h1>
          <p className={subtitleClass}>Create roles and choose the permissions each role has.</p>
        </div>
        <button type="button" className={secondaryButtonClass} onClick={() => void loadRoles()}>
          Refresh
        </button>
      </div>

      <AlertToast type="error" message={error} />
      <AlertToast type="success" message={message} />

      {loading ? (
        <p className={subtitleClass}>Loading...</p>
      ) : (
        <div className="flex flex-col gap-6">
          <div className={cardClass}>
            <div className="p-4 sm:p-6">
              <h2 className="mb-4 text-lg font-bold text-slate-900">Add role</h2>
              <AlertToast type="error" message={roleError} />
              <div className={formClass}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className={formLabelClass}>
                    Role name
                    <input
                      className={inputClass}
                      type="text"
                      value={newRoleName}
                      onChange={(event) => setNewRoleName(event.target.value)}
                      placeholder="e.g. support"
                      maxLength={40}
                    />
                  </label>
                  <label className={formLabelClass}>
                    Description
                    <input
                      className={inputClass}
                      type="text"
                      value={newRoleDescription}
                      onChange={(event) => setNewRoleDescription(event.target.value)}
                      placeholder="What is this role for?"
                      maxLength={120}
                    />
                  </label>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-700">
                    Permissions{' '}
                    <span className="font-normal text-slate-400">
                      ({newRolePermissions.length})
                    </span>
                  </p>
                  <PermissionCheckboxes
                    value={newRolePermissions}
                    onChange={setNewRolePermissions}
                  />
                </div>
                <div>
                  <button
                    type="button"
                    className={`${primaryButtonClass} px-4 py-2.5 text-sm`}
                    disabled={busyKey === 'role-new'}
                    onClick={() => void handleCreateRole()}
                  >
                    {busyKey === 'role-new' ? 'Creating...' : 'Create role'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">All roles</h2>
              <span className={subtitleClass}>{roles.length} total</span>
            </div>
            {roles.length === 0 ? (
              <div className={emptyStateClass}>No roles found.</div>
            ) : (
              <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {roles.map((role) => (
                  <RoleCard
                    key={role._id}
                    role={role}
                    busy={busyKey === `role-${role._id}`}
                    onEdit={setEditingRole}
                    onRemove={(entry) => void handleRemoveRole(entry)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {editingRole && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Edit role ${editingRole.name}`}
          onClick={() => {
            if (busyKey !== `role-${editingRole._id}`) setEditingRole(null);
          }}
        >
          <div
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-[0_12px_32px_rgba(15,23,42,0.25)] sm:rounded-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">Edit role</h2>
              <button
                type="button"
                className={`${secondaryButtonClass} px-3.5 py-2 text-sm`}
                disabled={busyKey === `role-${editingRole._id}`}
                onClick={() => setEditingRole(null)}
              >
                Close
              </button>
            </div>
            <RoleEditor
              key={editingRole._id}
              role={editingRole}
              busy={busyKey === `role-${editingRole._id}`}
              onSave={(roleId, input) => void handleSaveRole(roleId, input)}
              onCancel={() => setEditingRole(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
