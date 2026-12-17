import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { createAddressRequest, getAddressesRequest } from '../api/address';
import { LocationPickerMap } from '../components/LocationPickerMap';
import { useAuth } from '../context/AuthContext';
import {
  LIMITS,
  sanitizeNumberText,
  sanitizePhone,
  sanitizeText,
} from '../lib/validation';
import type { Address } from '../types/order';
import {
  cardClass,
  emptyStateClass,
  errorAlertClass,
  formClass,
  formLabelClass,
  formRowClass,
  inputClass,
  itemMetaClass,
  pageTitleClass,
  panelClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
} from '../ui';

export function AddressesPage() {
  const { user } = useAuth();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [showAddressForm, setShowAddressForm] = useState(false);
  const [formatAddress, setFormatAddress] = useState('');
  const [mobile, setMobile] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [addressError, setAddressError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const addressData = await getAddressesRequest(user.id);
      setAddresses(addressData.addresses);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load your addresses. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddAddress(event: FormEvent) {
    event.preventDefault();
    setAddressError(null);
    setMessage(null);

    const trimmedAddress = formatAddress.trim();
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (!trimmedAddress) {
      setAddressError('Address is required.');
      return;
    }

    if (!/^\+?\d{7,15}$/.test(mobile.trim())) {
      setAddressError('Mobile number must be 7 to 15 digits.');
      return;
    }

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setAddressError('Latitude must be between -90 and 90.');
      return;
    }

    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setAddressError('Longitude must be between -180 and 180.');
      return;
    }

    setBusy(true);

    try {
      const data = await createAddressRequest({
        formatAddress: trimmedAddress,
        mobile: mobile.trim(),
        latitude: lat,
        longitude: lng,
      });
      setAddresses((current) => [data.address, ...current]);
      setFormatAddress('');
      setMobile('');
      setLatitude('');
      setLongitude('');
      setShowAddressForm(false);
      setMessage('Address saved.');
    } catch (err) {
      setAddressError(err instanceof ApiError ? err.message : 'Could not save address.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className={subtitleClass}>Loading addresses...</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className={pageTitleClass}>My addresses</h1>
          <p className={subtitleClass}>Manage your delivery addresses.</p>
        </div>
        {!showAddressForm && (
          <button
            type="button"
            className={primaryButtonClass}
            onClick={() => {
              setShowAddressForm(true);
              setMessage(null);
              setAddressError(null);
            }}
          >
            + Add address
          </button>
        )}
      </div>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {showAddressForm && (
        <div className={`${panelClass} mb-6`}>
          <h2 className="mb-3 text-lg font-bold text-slate-900">New address</h2>
          <form className={formClass} onSubmit={handleAddAddress} noValidate>
            {addressError && <div className={errorAlertClass}>{addressError}</div>}
            <label className={formLabelClass}>
              Address
              <input
                className={inputClass}
                type="text"
                value={formatAddress}
                onChange={(event) =>
                  setFormatAddress(sanitizeText(event.target.value, LIMITS.address))
                }
                placeholder="Street, city"
                maxLength={LIMITS.address}
                required
              />
            </label>
            <label className={formLabelClass}>
              Mobile
              <input
                className={inputClass}
                type="tel"
                inputMode="tel"
                value={mobile}
                onChange={(event) => setMobile(sanitizePhone(event.target.value, LIMITS.phone))}
                placeholder="Phone number"
                maxLength={LIMITS.phone + 1}
                required
              />
            </label>
            <div>
              <p className={`${formLabelClass} mb-2`}>Location</p>
              <LocationPickerMap
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(String(lat));
                  setLongitude(String(lng));
                }}
              />
              <p className="mt-2 text-[13px] text-slate-500">
                Click the map to set your delivery location.
              </p>
            </div>
            <div className={formRowClass}>
              <label className={formLabelClass}>
                Latitude
                <input
                  className={inputClass}
                  type="text"
                  inputMode="decimal"
                  value={latitude}
                  onChange={(event) => setLatitude(sanitizeNumberText(event.target.value, 10))}
                  placeholder="40.1956"
                  maxLength={10}
                  required
                />
              </label>
              <label className={formLabelClass}>
                Longitude
                <input
                  className={inputClass}
                  type="text"
                  inputMode="decimal"
                  value={longitude}
                  onChange={(event) => setLongitude(sanitizeNumberText(event.target.value, 11))}
                  placeholder="29.0601"
                  maxLength={11}
                  required
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" className={primaryButtonClass} disabled={busy}>
                {busy ? 'Saving...' : 'Save address'}
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => {
                  setShowAddressForm(false);
                  setAddressError(null);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {addresses.length === 0 && !showAddressForm ? (
        <div className={emptyStateClass}>
          <p>You have no saved addresses yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {addresses.map((address) => (
            <div key={address._id} className={`${cardClass} p-4`}>
              <p className="font-semibold text-slate-900">
                {sanitizeText(address.formatAddress, LIMITS.address)}
              </p>
              <p className={itemMetaClass}>Mobile: {address.mobile}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
