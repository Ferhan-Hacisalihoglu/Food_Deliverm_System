import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getRestaurantOrdersRequest, updateOrderStatusRequest } from '../api/orders';
import { getMyRestaurantsRequest } from '../api/restaurants';
import { LIMITS, sanitizeText } from '../lib/validation';
import type { Order, OrderStatus } from '../types/order';
import type { Restaurant } from '../types/restaurant';
import {
  badgeBaseClass,
  badgeClosedClass,
  cardClass,
  dangerButtonClass,
  emptyStateClass,
  errorAlertClass,
  inputClass,
  itemMetaClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
  textLinkClass,
} from '../ui';

const statusLabels: Record<OrderStatus, string> = {
  placed: 'New order',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_rider: 'Ready for rider',
  rider_assigned: 'Rider assigned',
  picked_up: 'Picked up',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function statusBadgeClass(status: OrderStatus) {
  if (status === 'cancelled') return badgeClosedClass;
  if (status === 'delivered') return `${badgeBaseClass} bg-green-100 text-green-800`;
  if (status === 'placed') return `${badgeBaseClass} bg-red-100 text-red-800`;
  return `${badgeBaseClass} bg-amber-100 text-amber-900`;
}

function isPastOrder(status: OrderStatus) {
  return status === 'delivered' || status === 'cancelled';
}

interface OrderCardProps {
  order: Order;
  busy: boolean;
  onStatusChange: (order: Order, status: OrderStatus, doneMessage: string) => void;
}

function OrderCard({ order, busy, onStatusChange }: OrderCardProps) {
  return (
    <div className={`${cardClass} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Order #{order._id.slice(-6).toUpperCase()}
          </h2>
          <p className={itemMetaClass}>{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <span className={statusBadgeClass(order.status)}>
          {statusLabels[order.status] ?? order.status}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-1.5 border-y border-slate-100 py-3">
        {order.items.map((item) => (
          <div key={item.itemId} className="flex justify-between gap-3 text-sm text-slate-700">
            <span>
              {item.quantity} × {sanitizeText(item.name, LIMITS.menuItemName.max)}
            </span>
            <span className="whitespace-nowrap">${Number(item.lineTotal).toFixed(2)}</span>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-1 text-sm text-slate-600 sm:flex-row sm:justify-between">
        <span>
          Deliver to: {sanitizeText(order.deliveryAddress.formattedAddress, LIMITS.address)} ·{' '}
          {order.deliveryAddress.mobile}
        </span>
        <span className="whitespace-nowrap">
          <strong className="text-slate-900">Total ${Number(order.totalAmount).toFixed(2)}</strong>
        </span>
      </div>

      {!isPastOrder(order.status) && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {order.status === 'placed' && (
            <>
              <button
                type="button"
                className={primaryButtonClass}
                disabled={busy}
                onClick={() => onStatusChange(order, 'accepted', 'Order accepted.')}
              >
                {busy ? 'Saving...' : 'Accept order'}
              </button>
              <button
                type="button"
                className={dangerButtonClass}
                disabled={busy}
                onClick={() => onStatusChange(order, 'cancelled', 'Order cancelled.')}
              >
                Reject
              </button>
            </>
          )}
          {order.status === 'accepted' && (
            <>
              <button
                type="button"
                className={primaryButtonClass}
                disabled={busy}
                onClick={() => onStatusChange(order, 'preparing', 'Order is now preparing.')}
              >
                {busy ? 'Saving...' : 'Start preparing'}
              </button>
              <button
                type="button"
                className={dangerButtonClass}
                disabled={busy}
                onClick={() => onStatusChange(order, 'cancelled', 'Order cancelled.')}
              >
                Cancel
              </button>
            </>
          )}
          {order.status === 'preparing' && (
            <button
              type="button"
              className={primaryButtonClass}
              disabled={busy}
              onClick={() =>
                onStatusChange(order, 'ready_for_rider', 'Order is ready for a rider.')
              }
            >
              {busy ? 'Saving...' : 'Ready for rider'}
            </button>
          )}
          {order.status === 'ready_for_rider' && (
            <p className={itemMetaClass}>Waiting for a rider to take the order.</p>
          )}
        </div>
      )}
    </div>
  );
}

export function SellerOrdersPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRestaurants() {
      try {
        const data = await getMyRestaurantsRequest();

        if (!active) return;

        setRestaurants(data.restaurants);
        setSelectedRestaurantId((current) => current || data.restaurants[0]?._id || '');
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError ? err.message : 'Could not load your restaurants. Please try again.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRestaurants();

    return () => {
      active = false;
    };
  }, []);

  const loadOrders = useCallback(async (restaurantId: string) => {
    if (!restaurantId) {
      setOrders([]);
      return;
    }

    setOrdersLoading(true);
    setError(null);

    try {
      const data = await getRestaurantOrdersRequest(restaurantId);
      setOrders(data.orders);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load orders. Please try again.',
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders(selectedRestaurantId);
  }, [selectedRestaurantId, loadOrders]);

  async function handleStatusChange(order: Order, status: OrderStatus, doneMessage: string) {
    setBusyId(order._id);
    setError(null);
    setMessage(null);

    try {
      const data = await updateOrderStatusRequest(order._id, status);
      setOrders((current) =>
        current.map((entry) => (entry._id === order._id ? data.order : entry)),
      );
      setMessage(doneMessage);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the order.');
    } finally {
      setBusyId(null);
    }
  }

  const activeOrders = orders.filter((order) => !isPastOrder(order.status));
  const pastOrders = orders.filter((order) => isPastOrder(order.status));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Orders</h1>
          <p className={subtitleClass}>Accept orders and move them to the rider.</p>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => void loadOrders(selectedRestaurantId)}
          disabled={ordersLoading || !selectedRestaurantId}
        >
          Refresh
        </button>
      </div>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {loading ? (
        <p className={subtitleClass}>Loading restaurants...</p>
      ) : restaurants.length === 0 ? (
        <div className={emptyStateClass}>
          <p className="mb-3">Create a restaurant first to receive orders.</p>
          <Link to="/seller" className={primaryButtonClass}>
            Go to my restaurant
          </Link>
        </div>
      ) : (
        <>
          {restaurants.length > 1 && (
            <div className="mb-6 max-w-sm">
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-slate-700">
                Restaurant
                <select
                  className={inputClass}
                  value={selectedRestaurantId}
                  onChange={(event) => setSelectedRestaurantId(event.target.value)}
                >
                  {restaurants.map((restaurant) => (
                    <option key={restaurant._id} value={restaurant._id}>
                      {restaurant.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {ordersLoading ? (
            <p className={subtitleClass}>Loading orders...</p>
          ) : orders.length === 0 ? (
            <div className={emptyStateClass}>No orders yet.</div>
          ) : (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 text-xl font-bold text-slate-900">Active orders</h2>
                {activeOrders.length === 0 ? (
                  <div className={emptyStateClass}>No active orders right now.</div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {activeOrders.map((order) => (
                      <OrderCard
                        key={order._id}
                        order={order}
                        busy={busyId === order._id}
                        onStatusChange={(entry, status, doneMessage) =>
                          void handleStatusChange(entry, status, doneMessage)
                        }
                      />
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h2 className="mb-3 text-xl font-bold text-slate-900">Order history</h2>
                {pastOrders.length === 0 ? (
                  <div className={emptyStateClass}>No past orders yet.</div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {pastOrders.map((order) => (
                      <OrderCard
                        key={order._id}
                        order={order}
                        busy={false}
                        onStatusChange={(entry, status, doneMessage) =>
                          void handleStatusChange(entry, status, doneMessage)
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}

      <p className="mt-6 text-sm">
        <Link to="/seller" className={textLinkClass}>
          Back to my restaurant
        </Link>
      </p>
    </div>
  );
}
