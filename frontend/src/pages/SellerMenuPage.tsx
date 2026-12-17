import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import {
  createMenuItemRequest,
  deleteMenuItemRequest,
  getMenuItemsRequest,
  toggleMenuItemAvailabilityRequest,
  updateMenuItemRequest,
} from '../api/menuItems';
import { getMyRestaurantsRequest } from '../api/restaurants';
import type { MenuItem, Restaurant } from '../types/restaurant';
import {
  badgeClosedClass,
  badgeOpenClass,
  emptyStateClass,
  errorAlertClass,
  formClass,
  formLabelClass,
  formRowClass,
  inputClass,
  itemDescriptionClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
  textLinkClass,
} from '../ui';
import {
  LIMITS,
  safeImageUrl,
  sanitizeNumberText,
  sanitizeText,
  validateImageFile,
} from '../lib/validation';

type FormMode = 'add' | 'edit';

export function SellerMenuPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const loadItems = useCallback(async (id: string) => {
    const data = await getMenuItemsRequest(id);
    setItems(data.menuItems);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (!restaurantId) {
        setError('Invalid restaurant id.');
        setLoading(false);
        return;
      }

      try {
        const [restaurantData, menuData] = await Promise.all([
          getMyRestaurantsRequest(),
          getMenuItemsRequest(restaurantId),
        ]);

        if (!active) return;

        const current = restaurantData.restaurants.find((item) => item._id === restaurantId) ?? null;

        if (!current) {
          setError('Restaurant not found.');
          return;
        }

        setRestaurant(current);
        setItems(menuData.menuItems);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError ? err.message : 'Could not load the menu. Please try again.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [restaurantId]);

  useEffect(() => {
    if (formMode) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [formMode]);

  function resetForm() {
    setName('');
    setDescription('');
    setPrice('');
    setImage(null);
    setFormError(null);
  }

  function openAddForm() {
    resetForm();
    setEditingId(null);
    setFormMode('add');
    setMessage(null);
  }

  function startEdit(item: MenuItem) {
    setName(item.name);
    setDescription(item.description ?? '');
    setPrice(String(item.price));
    setImage(null);
    setFormError(null);
    setEditingId(item._id);
    setFormMode('edit');
    setMessage(null);
  }

  function closeForm() {
    setFormMode(null);
    setEditingId(null);
    resetForm();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setMessage(null);

    if (!restaurantId || !formMode) return;

    if (formMode === 'edit' && !editingId) return;

    const priceValue = Number(price);
    const trimmedName = name.trim();

    if (
      trimmedName.length < LIMITS.menuItemName.min ||
      trimmedName.length > LIMITS.menuItemName.max
    ) {
      setFormError(
        `Name must be ${LIMITS.menuItemName.min} to ${LIMITS.menuItemName.max} characters.`,
      );
      return;
    }

    if (!Number.isFinite(priceValue) || priceValue <= 0 || priceValue > 10000) {
      setFormError('Price must be between 0.01 and 10000.');
      return;
    }

    if (formMode === 'add' && !image) {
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
      if (formMode === 'edit' && editingId) {
        const data = await updateMenuItemRequest(editingId, {
          name: trimmedName,
          description: description.trim(),
          price: priceValue,
          image,
        });

        setItems((current) =>
          current.map((entry) => (entry._id === editingId ? data.menuItem : entry)),
        );
        setMessage('Menu item updated.');
        closeForm();
      } else {
        await createMenuItemRequest({
          restaurantId,
          name: trimmedName,
          description: description.trim() || undefined,
          price: priceValue,
          image: image as File,
        });

        resetForm();
        setFormMode(null);
        setMessage('Menu item added.');
        await loadItems(restaurantId);
      }
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : formMode === 'edit'
            ? 'Could not update menu item. Please try again.'
            : 'Could not add menu item. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(item: MenuItem) {
    setError(null);
    setMessage(null);

    try {
      const data = await toggleMenuItemAvailabilityRequest(item._id);
      setItems((current) =>
        current.map((entry) => (entry._id === item._id ? data.menuItem : entry)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update menu item.');
    }
  }

  async function handleDelete(item: MenuItem) {
    setError(null);
    setMessage(null);

    try {
      await deleteMenuItemRequest(item._id);
      setItems((current) => current.filter((entry) => entry._id !== item._id));

      if (editingId === item._id) {
        closeForm();
      }

      setMessage('Menu item deleted.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete menu item.');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <p className={subtitleClass}>Loading menu...</p>
      </div>
    );
  }

  if (error && !restaurant) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className={errorAlertClass}>{error}</div>
        <Link to="/seller" className={textLinkClass}>
          Back to seller panel
        </Link>
      </div>
    );
  }

  const availableCount = items.filter((item) => item.isAvailable).length;

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        to="/seller"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 no-underline transition hover:text-red-600"
      >
        <span aria-hidden="true">←</span> Back to my restaurant
      </Link>

      <div className="mt-4 mb-6 flex flex-col gap-5 overflow-hidden rounded-2xl bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center">
        {restaurant && safeImageUrl(restaurant.image) && (
          <img
            src={safeImageUrl(restaurant.image)}
            alt={restaurant.name}
            className="h-28 w-full shrink-0 rounded-xl bg-slate-100 object-cover sm:h-24 sm:w-36"
          />
        )}
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-xs font-bold tracking-wide text-red-600 uppercase">Menu manager</p>
          <h1 className={`${pageTitleClass} leading-tight`}>{restaurant?.name}</h1>
          <p className={subtitleClass}>Add, edit and organize your menu items.</p>
        </div>
        <div className="flex gap-3">
          <div className="flex-1 rounded-xl bg-slate-50 px-4 py-3 text-center sm:flex-none sm:min-w-24">
            <p className="text-xl font-bold text-slate-900">{items.length}</p>
            <p className="text-xs font-semibold text-slate-500">Items</p>
          </div>
          <div className="flex-1 rounded-xl bg-green-50 px-4 py-3 text-center sm:flex-none sm:min-w-24">
            <p className="text-xl font-bold text-green-700">{availableCount}</p>
            <p className="text-xs font-semibold text-green-700">Available</p>
          </div>
        </div>
      </div>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {!formMode && (
        <button type="button" className={`${primaryButtonClass} mb-6 w-full sm:w-auto`} onClick={openAddForm}>
          + Add menu item
        </button>
      )}

      {formMode && (
        <div ref={formRef} className="mb-6 scroll-mt-6 rounded-2xl bg-white p-6 shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              {formMode === 'edit' ? 'Edit menu item' : 'Add menu item'}
            </h2>
            <button type="button" className={secondaryButtonClass} onClick={closeForm}>
              Cancel
            </button>
          </div>
          {formError && <div className={errorAlertClass}>{formError}</div>}

          <form className={formClass} onSubmit={handleSubmit} noValidate>
            <div className={formRowClass}>
              <label className={formLabelClass}>
                Name
                <input
                  className={inputClass}
                  type="text"
                  value={name}
                  onChange={(event) =>
                    setName(sanitizeText(event.target.value, LIMITS.menuItemName.max))
                  }
                  placeholder="Item name"
                  minLength={LIMITS.menuItemName.min}
                  maxLength={LIMITS.menuItemName.max}
                  required
                />
              </label>
              <label className={formLabelClass}>
                Price
                <input
                  className={inputClass}
                  type="text"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) =>
                    setPrice(sanitizeNumberText(event.target.value, LIMITS.price))
                  }
                  placeholder="9.99"
                  maxLength={LIMITS.price}
                  required
                />
              </label>
            </div>

            <label className={formLabelClass}>
              Description
              <textarea
                className={inputClass}
                value={description}
                onChange={(event) =>
                  setDescription(sanitizeText(event.target.value, LIMITS.menuItemDescription))
                }
                placeholder="Short description"
                maxLength={LIMITS.menuItemDescription}
                rows={3}
              />
            </label>

            <label className={formLabelClass}>
              {formMode === 'edit' ? 'New image (optional)' : 'Image'}
              <input
                className={inputClass}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                required={formMode === 'add'}
              />
            </label>

            <div>
              <button type="submit" className={primaryButtonClass} disabled={saving}>
                {saving
                  ? 'Saving...'
                  : formMode === 'edit'
                    ? 'Save changes'
                    : 'Add item'}
              </button>
            </div>
          </form>
        </div>
      )}

      {items.length === 0 ? (
        <div className={`${emptyStateClass} flex flex-col items-center gap-4`}>
          <p>Your menu is empty. Add your first item to get started.</p>
          {!formMode && (
            <button type="button" className={primaryButtonClass} onClick={openAddForm}>
              + Add menu item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item._id}
              className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition hover:shadow-[0_12px_28px_rgba(15,23,42,0.12)] ${
                item.isAvailable ? '' : 'opacity-70'
              } ${editingId === item._id ? 'ring-2 ring-red-500' : ''}`}
            >
              <div className="relative">
                <img
                  src={safeImageUrl(item.image)}
                  alt={item.name}
                  className="h-44 w-full bg-slate-100 object-cover"
                />
                <span
                  className={`absolute top-3 left-3 shadow-sm ${item.isAvailable ? badgeOpenClass : badgeClosedClass}`}
                >
                  {item.isAvailable ? 'Available' : 'Unavailable'}
                </span>
                <span className="absolute top-3 right-3 rounded-full bg-white/95 px-3 py-1 text-sm font-bold text-red-600 shadow-sm">
                  ${Number(item.price).toFixed(2)}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <h3 className="text-[17px] font-bold text-slate-900">{item.name}</h3>
                {item.description ? (
                  <p className={`${itemDescriptionClass} line-clamp-2`}>{item.description}</p>
                ) : (
                  <p className="text-sm text-slate-400 italic">No description</p>
                )}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <button
                    type="button"
                    className="rounded-lg bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-700 transition hover:bg-red-100"
                    onClick={() => startEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="rounded-lg bg-slate-100 px-3 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-200"
                    onClick={() => void handleToggle(item)}
                  >
                    {item.isAvailable ? 'Mark unavailable' : 'Mark available'}
                  </button>
                  <button
                    type="button"
                    className="ml-auto rounded-lg px-3 py-2 text-[13px] font-semibold text-slate-400 transition hover:bg-red-50 hover:text-red-700"
                    onClick={() => void handleDelete(item)}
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
