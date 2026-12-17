import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  archiveComplaintRequest,
  banUserRequest,
  getAdminUsersRequest,
  getComplaintsRequest,
} from '../api/admin';
import {
  addRoleRequest,
  getRolesRequest,
  removeRoleRequest,
  updateRoleRequest,
  type RoleOption,
} from '../api/roles';
import type { AdminUser, Complaint, ComplaintProfile } from '../types/admin';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  dangerButtonClass,
  emptyStateClass,
  errorAlertClass,
  formClass,
  formLabelClass,
  inputClass,
  itemMetaClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
} from '../ui';

type AdminTab = 'complaints' | 'users' | 'roles';

const PERMISSION_OPTIONS = [
  { value: 'user', label: 'User' },
  { value: 'seller', label: 'Seller' },
  { value: 'rider', label: 'Rider' },
  { value: 'admin', label: 'Admin' },
  { value: 'role', label: 'Manage roles' },
];

function PermissionCheckboxes({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {PERMISSION_OPTIONS.map((option) => (
        <label
          key={option.value}
          className="flex items-center gap-1.5 text-sm text-slate-700"
        >
          <input
            type="checkbox"
            className="h-4 w-4 accent-red-600"
            checked={value.includes(option.value)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? [...value, option.value]
                  : value.filter((permission) => permission !== option.value),
              )
            }
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function RoleEditor({
  role,
  busy,
  onSave,
  onRemove,
}: {
  role: RoleOption;
  busy: boolean;
  onSave: (roleId: string, input: { name?: string; description?: string; permissions: string[] }) => void;
  onRemove: (role: RoleOption) => void;
}) {
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description ?? '');
  const [permissions, setPermissions] = useState<string[]>(role.permissions ?? []);
  const [error, setError] = useState<string | null>(null);

  function handleSave() {
    setError(null);

    const trimmedName = name.trim();

    if (!role.isSystem && !trimmedName) {
      setError('Role name is required.');
      return;
    }

    onSave(role._id, {
      ...(role.isSystem ? {} : { name: trimmedName }),
      description: description.trim(),
      permissions,
    });
  }

  return (
    <div className={`${cardClass} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1">
          <label className={formLabelClass}>
            Role name
            <input
              className={inputClass}
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={role.isSystem}
              maxLength={40}
            />
          </label>
        </div>
        <span className={role.isSystem ? badgeOpenClass : badgeClosedClass}>
          {role.isSystem ? 'System role' : 'Custom role'}
        </span>
      </div>

      <label className={`${formLabelClass} mt-3`}>
        Description
        <input
          className={inputClass}
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={120}
          placeholder="What is this role for?"
        />
      </label>

      <div className="mt-4">
        <p className="mb-2 text-sm font-semibold text-slate-700">Permissions</p>
        <PermissionCheckboxes value={permissions} onChange={setPermissions} />
      </div>

      {error && <div className={`${errorAlertClass} mt-3`}>{error}</div>}

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="button"
          className={primaryButtonClass}
          disabled={busy}
          onClick={handleSave}
        >
          {busy ? 'Saving...' : 'Save role'}
        </button>
        {!role.isSystem && (
          <button
            type="button"
            className={dangerButtonClass}
            disabled={busy}
            onClick={() => onRemove(role)}
          >
            Delete role
          </button>
        )}
      </div>
    </div>
  );
}

function ProfileRow({
  label,
  profile,
  busy,
  onBan,
}: {
  label: string;
  profile: ComplaintProfile | null;
  busy: boolean;
  onBan?: (profile: ComplaintProfile) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
      <div>
        <span className="font-semibold text-slate-900">{label}:</span>{' '}
        {profile ? (
          <span className="text-slate-700">{profile.email}</span>
        ) : (
          <span className="text-slate-400">Not available</span>
        )}
        {profile?.isBanned && (
          <span className={`${badgeClosedClass} ml-2`}>Banned</span>
        )}
      </div>
      {profile && onBan && (
        <button
          type="button"
          className={profile.isBanned ? secondaryButtonClass : dangerButtonClass}
          disabled={busy}
          onClick={() => onBan(profile)}
        >
          {profile.isBanned ? 'Unban' : 'Ban'}
        </button>
      )}
    </div>
  );
}

export function AdminPage() {
  const [tab, setTab] = useState<AdminTab>('complaints');
  const [complaintFilter, setComplaintFilter] = useState<'active' | 'archived'>('active');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDescription, setNewRoleDescription] = useState('');
  const [newRolePermissions, setNewRolePermissions] = useState<string[]>(['user']);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadComplaints = useCallback(async (filter: 'active' | 'archived') => {
    try {
      const data = await getComplaintsRequest(filter);
      setComplaints(data.complaints);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load complaints.');
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const data = await getAdminUsersRequest();
      setUsers(data.users);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load users.');
    }
  }, []);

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
      await Promise.all([loadComplaints(complaintFilter), loadUsers(), loadRoles()]);
      if (active) setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [complaintFilter, loadComplaints, loadUsers, loadRoles]);

  async function refresh() {
    setError(null);
    await Promise.all([loadComplaints(complaintFilter), loadUsers(), loadRoles()]);
  }

  async function handleBan(profile: ComplaintProfile, key: string) {
    setBusyKey(key);
    setError(null);
    setMessage(null);

    try {
      const data = await banUserRequest(profile.email, !profile.isBanned);
      setMessage(data.message);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the ban status.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUserBan(user: AdminUser) {
    await handleBan(
      { userId: user.id, email: user.email, isBanned: user.isBanned },
      `user-${user.id}`,
    );
  }

  async function handleArchive(complaint: Complaint) {
    setBusyKey(`complaint-${complaint._id}`);
    setError(null);
    setMessage(null);

    try {
      await archiveComplaintRequest(complaint._id);
      setMessage('Complaint archived.');
      await loadComplaints(complaintFilter);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not archive the complaint.');
    } finally {
      setBusyKey(null);
    }
  }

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
      await Promise.all([loadRoles(), loadUsers()]);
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
          <h1 className={pageTitleClass}>Admin panel</h1>
          <p className={subtitleClass}>Review complaints and manage accounts.</p>
        </div>
        <button type="button" className={secondaryButtonClass} onClick={() => void refresh()}>
          Refresh
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          className={tab === 'complaints' ? primaryButtonClass : secondaryButtonClass}
          onClick={() => setTab('complaints')}
        >
          Complaints
        </button>
        <button
          type="button"
          className={tab === 'users' ? primaryButtonClass : secondaryButtonClass}
          onClick={() => setTab('users')}
        >
          Users
        </button>
        <button
          type="button"
          className={tab === 'roles' ? primaryButtonClass : secondaryButtonClass}
          onClick={() => setTab('roles')}
        >
          Roles
        </button>
      </div>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {loading ? (
        <p className={subtitleClass}>Loading...</p>
      ) : tab === 'complaints' ? (
        <>
          <div className="mb-4 flex gap-2">
            <button
              type="button"
              className={complaintFilter === 'active' ? primaryButtonClass : secondaryButtonClass}
              onClick={() => setComplaintFilter('active')}
            >
              Active
            </button>
            <button
              type="button"
              className={
                complaintFilter === 'archived' ? primaryButtonClass : secondaryButtonClass
              }
              onClick={() => setComplaintFilter('archived')}
            >
              Archived
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className={emptyStateClass}>
              {complaintFilter === 'active'
                ? 'There are no active complaints.'
                : 'There are no archived complaints.'}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {complaints.map((complaint) => (
                <div key={complaint._id} className={`${cardClass} p-4 sm:p-5`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{complaint.title}</h2>
                      <p className={itemMetaClass}>
                        {new Date(complaint.createdAt).toLocaleString()}
                        {complaint.restaurantName ? ` · ${complaint.restaurantName}` : ''}
                      </p>
                    </div>
                    <span className={complaint.isArchived ? badgeClosedClass : badgeOpenClass}>
                      {complaint.isArchived ? 'Archived' : 'Active'}
                    </span>
                  </div>

                  <p className="mt-3 text-sm whitespace-pre-line text-slate-700">
                    {complaint.description}
                  </p>

                  <div className="mt-4 flex flex-col gap-2">
                    <ProfileRow label="Customer" profile={complaint.customer} busy={false} />
                    <ProfileRow
                      label="Seller"
                      profile={complaint.seller}
                      busy={busyKey === `complaint-${complaint._id}-seller`}
                      onBan={(profile) =>
                        void handleBan(profile, `complaint-${complaint._id}-seller`)
                      }
                    />
                    <ProfileRow
                      label="Rider"
                      profile={complaint.rider}
                      busy={busyKey === `complaint-${complaint._id}-rider`}
                      onBan={(profile) =>
                        void handleBan(profile, `complaint-${complaint._id}-rider`)
                      }
                    />
                  </div>

                  {!complaint.isArchived && (
                    <div className="mt-4">
                      <button
                        type="button"
                        className={secondaryButtonClass}
                        disabled={busyKey === `complaint-${complaint._id}`}
                        onClick={() => void handleArchive(complaint)}
                      >
                        {busyKey === `complaint-${complaint._id}` ? 'Saving...' : 'Archive'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : tab === 'users' ? (
        users.length === 0 ? (
          <div className={emptyStateClass}>No users found.</div>
        ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isProtected =
                  user.roleName === 'admin' || user.roleName === 'role';

                return (
                  <tr key={user.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-medium break-all text-slate-900">
                      {user.email}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{user.roleName ?? 'None'}</td>
                    <td className="px-4 py-3">
                      <span className={user.isBanned ? badgeClosedClass : badgeOpenClass}>
                        {user.isBanned ? 'Banned' : 'Active'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {isProtected ? (
                        <span className={itemMetaClass}>Protected</span>
                      ) : (
                        <button
                          type="button"
                          className={user.isBanned ? secondaryButtonClass : dangerButtonClass}
                          disabled={busyKey === `user-${user.id}`}
                          onClick={() => void handleUserBan(user)}
                        >
                          {busyKey === `user-${user.id}`
                            ? 'Saving...'
                            : user.isBanned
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
        )
      ) : (
        <div className="flex flex-col gap-5">
          <div className={cardClass}>
            <div className="p-4 sm:p-5">
              <h2 className="mb-3 text-lg font-bold text-slate-900">Add role</h2>
              {roleError && <div className={errorAlertClass}>{roleError}</div>}
              <div className={formClass}>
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
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-700">Permissions</p>
                  <PermissionCheckboxes
                    value={newRolePermissions}
                    onChange={setNewRolePermissions}
                  />
                </div>
                <div>
                  <button
                    type="button"
                    className={primaryButtonClass}
                    disabled={busyKey === 'role-new'}
                    onClick={() => void handleCreateRole()}
                  >
                    {busyKey === 'role-new' ? 'Creating...' : 'Create role'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {roles.length === 0 ? (
            <div className={emptyStateClass}>No roles found.</div>
          ) : (
            roles.map((role) => (
              <RoleEditor
                key={role._id}
                role={role}
                busy={busyKey === `role-${role._id}`}
                onSave={(roleId, input) => void handleSaveRole(roleId, input)}
                onRemove={(entry) => void handleRemoveRole(entry)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
