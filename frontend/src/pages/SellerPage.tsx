import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { LocationPickerMap } from '../components/LocationPickerMap';
import {
  LIMITS,
  safeImageUrl,
  sanitizeNumberText,
  sanitizePhone,
  sanitizeText,
  validateImageFile,
} from '../lib/validation';
import {
  createRestaurantRequest,
  deleteRestaurantRequest,
  getMyRestaurantsRequest,
  updateRestaurantRequest,
  updateRestaurantStatusRequest,
} from '../api/restaurants';
import type { Restaurant } from '../types/restaurant';
import {
  badgeClosedClass,
  badgeOpenClass,
  dangerButtonClass,
  errorAlertClass,
  formClass,
  formLabelClass,
  formRowClass,
  inputClass,
  itemDescriptionClass,
  itemMetaClass,
  pageTitleClass,
  panelClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
} from '../ui';

export function SellerPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [formattedAddress, setFormattedAddress] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMode, setFormMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const loadRestaurants = useCallback(async () => {
    try {
      const data = await getMyRestaurantsRequest();
      setRestaurants(data.restaurants);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load your restaurants. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getMyRestaurantsRequest();

        if (!active) return;

        setRestaurants(data.restaurants);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : 'Could not load your restaurants. Please try again.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (formMode === 'edit') {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [formMode]);

  function resetForm() {
    setName('');
    setDescription('');
    setPhone('');
    setLatitude('');
    setLongitude('');
    setFormattedAddress('');
    setImage(null);
    setFormError(null);
  }

  function startEdit(restaurant: Restaurant) {
    const [lng, lat] = restaurant.autoLocation?.coordinates ?? [NaN, NaN];

    setName(restaurant.name);
    setDescription(restaurant.description ?? '');
    setPhone(String(restaurant.phone ?? ''));
    setLatitude(Number.isFinite(lat) ? String(lat) : '');
    setLongitude(Number.isFinite(lng) ? String(lng) : '');
    setFormattedAddress(restaurant.autoLocation?.formattedAddress ?? '');
    setImage(null);
    setFormError(null);
    setMessage(null);
    setEditingId(restaurant._id);
    setFormMode('edit');
  }

  function cancelEdit() {
    setFormMode(null);
    setEditingId(null);
    resetForm();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setMessage(null);

    const isEdit = formMode === 'edit' && editingId !== null;

    const lat = Number(latitude);
    const lng = Number(longitude);

    const trimmedName = name.trim();

    if (
      trimmedName.length < LIMITS.restaurantName.min ||
      trimmedName.length > LIMITS.restaurantName.max
    ) {
      setFormError(
        `Name must be ${LIMITS.restaurantName.min} to ${LIMITS.restaurantName.max} characters.`,
      );
      return;
    }

    if (!/^\+?\d{7,15}$/.test(phone.trim())) {
      setFormError('Phone must be 7 to 15 digits.');
      return;
    }

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setFormError('Latitude must be between -90 and 90.');
      return;
    }

    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setFormError('Longitude must be between -180 and 180.');
      return;
    }

    if (!isEdit && !image) {
      setFormError('Please choose an image.');
      return;
    }

    if (image) {
      const imageError = validateImageFile(image);

      if (imageError) {
        setFormError(imageError);
        return;
      }
    }

    setSaving(true);

    try {
      if (isEdit && editingId) {
        const data = await updateRestaurantRequest(editingId, {
          name: trimmedName,
          description: description.trim(),
          phone: phone.trim(),
          latitude: lat,
          longitude: lng,
          formattedAddress: formattedAddress.trim() || undefined,
          image,
        });

        setRestaurants((current) =>
          current.map((item) => (item._id === editingId ? data.restaurant : item)),
        );
        setMessage('Restaurant updated successfully.');
        cancelEdit();
      } else {
        await createRestaurantRequest({
          name: trimmedName,
          description: description.trim() || undefined,
          phone: phone.trim(),
          latitude: lat,
          longitude: lng,
          formattedAddress: formattedAddress.trim() || undefined,
          image: image as File,
        });

        resetForm();
        setMessage('Restaurant created successfully.');
        await loadRestaurants();
      }
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : formMode === 'edit'
            ? 'Could not update restaurant. Please try again.'
            : 'Could not create restaurant. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(restaurant: Restaurant) {
    setError(null);
    setMessage(null);

    try {
      const data = await updateRestaurantStatusRequest(restaurant._id, !restaurant.isOpen);
      setRestaurants((current) =>
        current.map((item) => (item._id === restaurant._id ? data.restaurant : item)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update restaurant status.');
    }
  }

  async function handleDelete(restaurant: Restaurant) {
    setError(null);
    setMessage(null);

    try {
      await deleteRestaurantRequest(restaurant._id);
      setRestaurants((current) => current.filter((item) => item._id !== restaurant._id));
      if (editingId === restaurant._id) cancelEdit();
      setMessage('Restaurant deleted successfully.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete restaurant.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className={pageTitleClass}>My restaurant</h1>
        <p className={subtitleClass}>Manage your restaurant and menu.</p>
      </div>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {(formMode === 'edit' || (!loading && restaurants.length === 0)) && (
        <div ref={formRef} className={`${panelClass} scroll-mt-6`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              {formMode === 'edit' ? 'Edit restaurant' : 'Create restaurant'}
            </h2>
            {formMode === 'edit' && (
              <button type="button" className={secondaryButtonClass} onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
          {formError && <div className={errorAlertClass}>{formError}</div>}

          <form className={formClass} onSubmit={handleSubmit} noValidate>
            <label className={formLabelClass}>
              Name
              <input
                className={inputClass}
                type="text"
                value={name}
                onChange={(event) =>
                  setName(sanitizeText(event.target.value, LIMITS.restaurantName.max))
                }
                placeholder="Restaurant name"
                minLength={LIMITS.restaurantName.min}
                maxLength={LIMITS.restaurantName.max}
                required
              />
            </label>

            <label className={formLabelClass}>
              Description
              <textarea
                className={inputClass}
                value={description}
                onChange={(event) =>
                  setDescription(sanitizeText(event.target.value, LIMITS.restaurantDescription))
                }
                placeholder="Short description"
                maxLength={LIMITS.restaurantDescription}
                rows={3}
              />
            </label>

            <label className={formLabelClass}>
              Phone
              <input
                className={inputClass}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(sanitizePhone(event.target.value, LIMITS.phone))}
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
              <p className="mt-2 text-[13px] text-slate-500">Click the map to set the restaurant location.</p>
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
                  placeholder="41.0082"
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
                  placeholder="28.9784"
                  maxLength={11}
                  required
                />
              </label>
            </div>

            <label className={formLabelClass}>
              Address
              <input
                className={inputClass}
                type="text"
                value={formattedAddress}
                onChange={(event) =>
                  setFormattedAddress(sanitizeText(event.target.value, LIMITS.address))
                }
                placeholder="Street, city"
                maxLength={LIMITS.address}
              />
            </label>

            <label className={formLabelClass}>
              {formMode === 'edit' ? 'New image (optional)' : 'Image'}
              <input
                className={inputClass}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                required={formMode !== 'edit'}
              />
            </label>

            <div>
              <button type="submit" className={primaryButtonClass} disabled={saving}>
                {saving
                  ? formMode === 'edit'
                    ? 'Saving...'
                    : 'Creating...'
                  : formMode === 'edit'
                    ? 'Save changes'
                    : 'Create restaurant'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p className={subtitleClass}>Loading restaurant...</p>
      ) : restaurants.length === 0 ? null : (
        <div className="flex flex-col gap-4">
          {restaurants.map((restaurant) => (
            <div
              key={restaurant._id}
              className="flex flex-col gap-5 rounded-2xl bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:flex-row"
            >
              <img
                src={safeImageUrl(restaurant.image)}
                alt={restaurant.name}
                className="h-48 w-full shrink-0 rounded-xl bg-slate-100 object-cover sm:h-[130px] sm:w-[180px]"
              />
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <h3 className="text-[17px] font-bold text-slate-900">{restaurant.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className={restaurant.isOpen ? badgeOpenClass : badgeClosedClass}>
                      {restaurant.isOpen ? 'Open' : 'Closed'}
                    </span>
                  </div>
                </div>
                {restaurant.description && (
                  <p className={itemDescriptionClass}>{restaurant.description}</p>
                )}
                {restaurant.autoLocation?.formattedAddress && (
                  <p className={itemMetaClass}>{restaurant.autoLocation.formattedAddress}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link
                    to={`/seller/restaurants/${restaurant._id}/menu`}
                    className={primaryButtonClass}
                  >
                    Manage menu
                  </Link>
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => startEdit(restaurant)}
                  >
                    Edit restaurant
                  </button>
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => void handleToggleStatus(restaurant)}
                  >
                    {restaurant.isOpen ? 'Close restaurant' : 'Open restaurant'}
                  </button>
                  <button
                    type="button"
                    className={dangerButtonClass}
                    onClick={() => void handleDelete(restaurant)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
