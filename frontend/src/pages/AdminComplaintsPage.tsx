import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { archiveComplaintRequest, banUserRequest, getComplaintsRequest } from '../api/admin';
import { ProfileRow } from '../components/AdminComponents';
import { AlertToast } from '../components/Toaster';
import type { Complaint, ComplaintProfile } from '../types/admin';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  emptyStateClass,
  itemMetaClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
} from '../ui';

export function AdminComplaintsPage() {
  const [complaintFilter, setComplaintFilter] = useState<'active' | 'archived'>('active');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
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

  useEffect(() => {
    let active = true;

    async function load() {
      await loadComplaints(complaintFilter);
      if (active) setLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [complaintFilter, loadComplaints]);

  async function handleBan(profile: ComplaintProfile, key: string) {
    setBusyKey(key);
    setError(null);
    setMessage(null);

    try {
      const data = await banUserRequest(profile.email, !profile.isBanned);
      setMessage(data.message);
      await loadComplaints(complaintFilter);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the ban status.');
    } finally {
      setBusyKey(null);
    }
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

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Complaints</h1>
          <p className={subtitleClass}>Review complaints and manage reported accounts.</p>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => void loadComplaints(complaintFilter)}
        >
          Refresh
        </button>
      </div>

      <AlertToast type="error" message={error} />
      <AlertToast type="success" message={message} />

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
          className={complaintFilter === 'archived' ? primaryButtonClass : secondaryButtonClass}
          onClick={() => setComplaintFilter('archived')}
        >
          Archived
        </button>
      </div>

      {loading ? (
        <p className={subtitleClass}>Loading...</p>
      ) : complaints.length === 0 ? (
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
                  onBan={(profile) => void handleBan(profile, `complaint-${complaint._id}-seller`)}
                />
                <ProfileRow
                  label="Rider"
                  profile={complaint.rider}
                  busy={busyKey === `complaint-${complaint._id}-rider`}
                  onBan={(profile) => void handleBan(profile, `complaint-${complaint._id}-rider`)}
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
    </div>
  );
}
