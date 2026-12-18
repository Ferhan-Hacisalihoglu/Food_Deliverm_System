import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getSelectableRolesRequest, type RoleOption } from '../api/roles';
import { AuthLayout } from '../components/AuthLayout';
import { AlertToast } from '../components/Toaster';
import { useAuth } from '../context/AuthContext';
import { primaryButtonClass, subtitleClass } from '../ui';

export function RoleSelectPage() {
  const { selectRole } = useAuth();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRoles() {
      try {
        const data = await getSelectableRolesRequest();

        if (!active) return;

        setRoles(data.roles);
      } catch (err) {
        if (!active) return;

        setError(err instanceof ApiError ? err.message : 'Could not load roles. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRoles();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit() {
    if (!selectedId) {
      setError('Please choose a role.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await selectRole(selectedId);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Choose a role" subtitle="Pick the role you want to use in the app.">
      <AlertToast type="error" message={error} />

      {loading ? (
        <p className={`${subtitleClass} mb-5`}>Loading roles...</p>
      ) : roles.length === 0 ? (
        <p className={`${subtitleClass} mb-5`}>No roles found.</p>
      ) : (
        <div className="mb-5 flex flex-col gap-2.5">
          {roles.map((role) => (
            <button
              key={role._id}
              type="button"
              className={`flex flex-col items-start gap-0.5 rounded-lg border bg-white px-4 py-3.5 text-left text-slate-900 transition disabled:cursor-not-allowed disabled:opacity-60 ${
                selectedId === role._id
                  ? 'border-red-600 ring-2 ring-red-100'
                  : 'border-slate-300 hover:border-red-600'
              }`}
              onClick={() => setSelectedId(role._id)}
              disabled={submitting}
            >
              <span className="text-[15px] font-bold capitalize">{role.name}</span>
              {role.description && (
                <span className="text-[13px] font-normal text-slate-500">{role.description}</span>
              )}
            </button>
          ))}
        </div>
      )}

      <button
        type="button"
        className={`${primaryButtonClass} w-full`}
        onClick={() => void handleSubmit()}
        disabled={submitting || loading || roles.length === 0}
      >
        {submitting ? 'Saving...' : 'Continue'}
      </button>
    </AuthLayout>
  );
}
