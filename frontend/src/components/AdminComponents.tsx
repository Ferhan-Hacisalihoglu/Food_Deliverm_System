import { useState } from 'react';
import type { RoleOption } from '../api/roles';
import type { ComplaintProfile } from '../types/admin';
import { AlertToast } from './Toaster';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  dangerButtonClass,
  formLabelClass,
  inputClass,
  itemDescriptionClass,
  itemMetaClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../ui';

export const PERMISSION_OPTIONS = [
  { value: 'user', label: 'User', description: 'Order food, manage cart and addresses' },
  { value: 'seller', label: 'Seller', description: 'Manage restaurants, menus and orders' },
  { value: 'rider', label: 'Rider', description: 'Deliver assigned orders' },
  { value: 'admin', label: 'Admin', description: 'Review complaints and manage users' },
  { value: 'role', label: 'Manage roles', description: 'Create, edit and delete roles' },
];

export function permissionLabel(value: string) {
  return PERMISSION_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function PermissionCheckboxes({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {PERMISSION_OPTIONS.map((option) => {
        const checked = value.includes(option.value);

        return (
          <label
            key={option.value}
            className={`permission-option flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition ${
              checked ? 'permission-option--checked' : ''
            }`}
          >
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
              checked={checked}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...value, option.value]
                    : value.filter((permission) => permission !== option.value),
                )
              }
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="permission-title text-sm font-semibold">{option.label}</span>
              <span className="permission-description text-xs">{option.description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function RoleCard({
  role,
  busy,
  onEdit,
  onRemove,
}: {
  role: RoleOption;
  busy: boolean;
  onEdit: (role: RoleOption) => void;
  onRemove: (role: RoleOption) => void;
}) {
  return (
    <div className={`${cardClass} flex flex-col gap-3 p-4 sm:p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-[17px] font-bold break-words text-slate-900">{role.name}</h3>
          {role.description ? (
            <p className={`${itemDescriptionClass} mt-1`}>{role.description}</p>
          ) : (
            <p className={`${itemMetaClass} mt-1 italic`}>No description</p>
          )}
        </div>
        <span className={role.isSystem ? badgeOpenClass : badgeClosedClass}>
          {role.isSystem ? 'System role' : 'Custom role'}
        </span>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          Permissions ({role.permissions.length})
        </p>
        {role.permissions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {role.permissions.map((permission) => (
              <span key={permission} className={badgeOpenClass}>
                {permissionLabel(permission)}
              </span>
            ))}
          </div>
        ) : (
          <span className={itemMetaClass}>None</span>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
        <button
          type="button"
          className={`${secondaryButtonClass} px-3.5 py-2 text-sm`}
          disabled={busy}
          onClick={() => onEdit(role)}
        >
          Edit
        </button>
        <button
          type="button"
          className={`${dangerButtonClass} ml-auto px-3.5 py-2 text-sm`}
          disabled={busy || role.isSystem}
          title={role.isSystem ? 'System roles cannot be deleted' : undefined}
          onClick={() => onRemove(role)}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export function RoleEditor({
  role,
  busy,
  onSave,
  onCancel,
}: {
  role: RoleOption;
  busy: boolean;
  onSave: (roleId: string, input: { name?: string; description?: string; permissions: string[] }) => void;
  onCancel: () => void;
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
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

      <label className={formLabelClass}>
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

      <div>
        <p className="mb-2 text-sm font-semibold text-slate-700">
          Permissions <span className="font-normal text-slate-400">({permissions.length})</span>
        </p>
        <PermissionCheckboxes value={permissions} onChange={setPermissions} />
      </div>

      <AlertToast type="error" message={error} />

      <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
        <button
          type="button"
          className={`${primaryButtonClass} px-4 py-2.5 text-sm`}
          disabled={busy}
          onClick={handleSave}
        >
          {busy ? 'Saving...' : 'Save role'}
        </button>
        <button
          type="button"
          className={`${secondaryButtonClass} px-4 py-2.5 text-sm`}
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function ProfileRow({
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
        {profile?.isBanned && <span className={`${badgeClosedClass} ml-2`}>Banned</span>}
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
