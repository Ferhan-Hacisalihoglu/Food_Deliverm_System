import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { addToCartRequest } from '../api/cart';
import { getMenuItemsRequest } from '../api/menuItems';
import { getRestaurantRequest } from '../api/restaurants';
import { safeImageUrl } from '../lib/validation';
import type { MenuItem, Restaurant } from '../types/restaurant';
import {
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  emptyStateClass,
  errorAlertClass,
  itemDescriptionClass,
  itemMetaClass,
  pageTitleClass,
  primaryButtonClass,
  subtitleClass,
  successAlertClass,
  textLinkClass,
} from '../ui';

export function RestaurantDetailPage() {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [cartMessage, setCartMessage] = useState<string | null>(null);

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
          getRestaurantRequest(restaurantId),
          getMenuItemsRequest(restaurantId),
        ]);

        if (!active) return;

        setRestaurant(restaurantData.restaurant);
        setMenuItems(menuData.menuItems);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : 'Could not load the restaurant. Please try again.',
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

  async function handleAddToCart(item: MenuItem) {
    if (!restaurantId) return;

    setCartError(null);
    setCartMessage(null);
    setAddingId(item._id);

    try {
      await addToCartRequest(item._id, restaurantId, 1);
      setCartMessage(`${item.name} added to cart.`);
    } catch (err) {
      setCartError(err instanceof ApiError ? err.message : 'Could not add item to cart.');
    } finally {
      setAddingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl">
        <p className={subtitleClass}>Loading restaurant...</p>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className={errorAlertClass}>{error ?? 'Restaurant not found.'}</div>
        <Link to="/" className={textLinkClass}>
          Back to restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/" className={textLinkClass}>
          Back to restaurants
        </Link>
        <Link to="/cart" className={textLinkClass}>
          View cart
        </Link>
      </div>

      {cartError && <div className={`${errorAlertClass} mt-4`}>{cartError}</div>}
      {cartMessage && <div className={`${successAlertClass} mt-4`}>{cartMessage}</div>}

      <div className={`${cardClass} mt-5 mb-2 flex flex-col gap-6 p-5 sm:flex-row sm:items-start`}>
        <img
          src={safeImageUrl(restaurant.image)}
          alt={restaurant.name}
          className="h-48 w-full shrink-0 rounded-xl bg-slate-100 object-cover sm:h-40 sm:w-60"
        />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2.5">
            <h1 className={pageTitleClass}>{restaurant.name}</h1>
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
          <p className={itemMetaClass}>Phone: {restaurant.phone}</p>
        </div>
      </div>

      <h2 className="mt-6 mb-4 text-xl font-bold text-slate-900">Menu</h2>

      {menuItems.length === 0 ? (
        <div className={emptyStateClass}>This restaurant has no menu items yet.</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {menuItems.map((item) => (
            <div key={item._id} className={`${cardClass} flex flex-col overflow-hidden`}>
              <img
                src={safeImageUrl(item.image)}
                alt={item.name}
                className="h-40 w-full bg-slate-100 object-cover"
              />
              <div className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2.5">
                  <h3 className="text-[17px] font-bold text-slate-900">{item.name}</h3>
                  <span className="font-bold whitespace-nowrap text-red-600">
                    ${Number(item.price).toFixed(2)}
                  </span>
                </div>
                {item.description && <p className={itemDescriptionClass}>{item.description}</p>}
                {!item.isAvailable ? (
                  <span className={badgeClosedClass}>Unavailable</span>
                ) : (
                  <button
                    type="button"
                    className={`${primaryButtonClass} mt-2`}
                    onClick={() => void handleAddToCart(item)}
                    disabled={addingId === item._id || !restaurant.isOpen}
                  >
                    {addingId === item._id ? 'Adding...' : 'Add to cart'}
                  </button>
                )}
                {!restaurant.isOpen && item.isAvailable && (
                  <p className={itemMetaClass}>This restaurant is closed.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
