import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getNearbyRestaurantsRequest } from '../api/restaurants';
import { AlertToast } from '../components/Toaster';
import { toast } from '../lib/toast';
import { LIMITS, safeImageUrl, sanitizeText } from '../lib/validation';
import type { Restaurant } from '../types/restaurant';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  emptyStateClass,
  inputClass,
  itemDescriptionClass,
  itemMetaClass,
  pageTitleClass,
  secondaryButtonClass,
  subtitleClass,
} from '../ui';

type StatusFilter = 'all' | 'open' | 'closed';

export function HomePage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  useEffect(() => {
    let active = true;

    async function load(latitude?: number, longitude?: number) {
      try {
        const data = await getNearbyRestaurantsRequest(latitude, longitude);

        if (!active) return;

        setRestaurants(data.restaurants);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError ? err.message : 'Could not load restaurants. Please try again.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    setLoading(true);
    setError(null);

    if (!navigator.geolocation) {
      toast.info('Location is not supported. Showing all restaurants.');
      void load();
    } else {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          void load(position.coords.latitude, position.coords.longitude);
        },
        () => {
          if (!active) return;

          toast.info('Location unavailable. Showing all restaurants.');
          void load();
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
      );
    }

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return restaurants.filter((restaurant) => {
      if (status === 'open' && !restaurant.isOpen) return false;
      if (status === 'closed' && restaurant.isOpen) return false;
      if (!q) return true;

      return (
        restaurant.name.toLowerCase().includes(q) ||
        (restaurant.description ?? '').toLowerCase().includes(q) ||
        (restaurant.autoLocation?.formattedAddress ?? '').toLowerCase().includes(q)
      );
    });
  }, [restaurants, query, status]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Restaurants near you</h1>
          <p className={subtitleClass}>Find a place and browse its menu.</p>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:flex-row sm:p-4">
        <input
          type="search"
          className={inputClass}
          placeholder="Search by name, description or address"
          value={query}
          onChange={(event) => setQuery(sanitizeText(event.target.value, LIMITS.search))}
          maxLength={LIMITS.search}
          aria-label="Search restaurants"
        />
        <select
          className={`${inputClass} sm:w-48`}
          value={status}
          onChange={(event) => setStatus(event.target.value as StatusFilter)}
          aria-label="Filter by status"
        >
          <option value="all">All restaurants</option>
          <option value="open">Open now</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <AlertToast type="error" message={error} />

      {loading ? (
        <p className={subtitleClass}>Loading restaurants...</p>
      ) : restaurants.length === 0 ? (
        <div className={emptyStateClass}>No restaurants found near you.</div>
      ) : filtered.length === 0 ? (
        <div className={emptyStateClass}>No restaurants match your filters.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((restaurant) => (
            <Link
              key={restaurant._id}
              to={`/restaurants/${restaurant._id}`}
              className={`${cardClass} flex flex-col overflow-hidden text-inherit no-underline transition hover:shadow-[0_12px_28px_rgba(15,23,42,0.14)]`}
            >
              <img
                src={safeImageUrl(restaurant.image)}
                alt={restaurant.name}
                className="h-36 w-full bg-slate-100 object-cover sm:h-40"
              />
              <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2.5">
                  <h3 className="text-[17px] font-bold text-slate-900">{restaurant.name}</h3>
                  <span className={restaurant.isOpen ? badgeOpenClass : badgeClosedClass}>
                    {restaurant.isOpen ? 'Open' : 'Closed'}
                  </span>
                </div>
                {restaurant.description && (
                  <p className={itemDescriptionClass}>{restaurant.description}</p>
                )}
                {restaurant.autoLocation?.formattedAddress && (
                  <p className={itemMetaClass}>{restaurant.autoLocation.formattedAddress}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
