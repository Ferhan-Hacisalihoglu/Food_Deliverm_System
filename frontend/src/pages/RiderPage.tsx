import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import {
  assignRiderOrderRequest,
  cancelRiderOrderRequest,
  deliverRiderOrderRequest,
  getRiderOrderHistoryRequest,
  getRiderOrdersRequest,
  pickUpRiderOrderRequest,
} from '../api/rider';
import type { OrderStatus, RiderOrder } from '../types/order';
import {
  badgeBaseClass,
  cardClass,
  emptyStateClass,
  errorAlertClass,
  itemMetaClass,
  pageTitleClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  successAlertClass,
} from '../ui';

const statusLabels: Record<OrderStatus, string> = {
  placed: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_rider: 'Ready for pickup',
  rider_assigned: 'Assigned to you',
  picked_up: 'Picked up',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function OrderDetails({ order }: { order: RiderOrder }) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{order.restaurantName}</h2>
          <p className={itemMetaClass}>{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`${badgeBaseClass} bg-amber-100 text-amber-900`}>
            {statusLabels[order.status] ?? order.status}
          </span>
          <span className={`${badgeBaseClass} bg-green-100 text-green-800`}>
            ${Number(order.riderAmount).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-1 text-sm text-slate-600">
        <p>
          <span className="font-semibold text-slate-900">Pick up:</span> {order.restaurantName}
          {order.restaurantAddress ? ` · ${order.restaurantAddress}` : ''}
        </p>
        {order.restaurantPhone && (
          <p>
            <span className="font-semibold text-slate-900">Restaurant phone:</span>{' '}
            {order.restaurantPhone}
          </p>
        )}
        {typeof order.pickupDistanceKm === 'number' && (
          <p>
            <span className="font-semibold text-slate-900">Distance to restaurant:</span>{' '}
            {Number(order.pickupDistanceKm).toFixed(1)} km
          </p>
        )}
        <p>
          <span className="font-semibold text-slate-900">Deliver to:</span>{' '}
          {order.deliveryAddress.formattedAddress}
        </p>
        <p>
          <span className="font-semibold text-slate-900">Customer phone:</span>{' '}
          {order.deliveryAddress.mobile}
        </p>
        <p>
          <span className="font-semibold text-slate-900">Distance:</span>{' '}
          {Number(order.distance).toFixed(1)} km
        </p>
      </div>

      <div className="mt-3 flex flex-col gap-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
        {order.items.map((item) => (
          <div key={item.itemId} className="flex justify-between gap-3">
            <span>
              {item.quantity} × {item.name}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export function RiderPage() {
  const [orders, setOrders] = useState<RiderOrder[]>([]);
  const [history, setHistory] = useState<RiderOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);

  const loadOrders = useCallback(
    async (coords: { latitude: number; longitude: number } | null) => {
      setLoading(true);
      setError(null);

      try {
        const [data, historyData] = await Promise.all([
          getRiderOrdersRequest(coords?.latitude, coords?.longitude),
          getRiderOrderHistoryRequest(),
        ]);
        setOrders(data.orders);
        setHistory(historyData.orders);
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : 'Could not load deliveries. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;

    if (!navigator.geolocation) {
      void loadOrders(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) => {
        if (!active) return;

        const coords = {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
        };
        setPosition(coords);
        void loadOrders(coords);
      },
      () => {
        if (!active) return;

        setError('Location is off. Showing all available orders within 50 km when location is on.');
        void loadOrders(null);
      },
    );

    return () => {
      active = false;
    };
  }, [loadOrders]);

  async function runAction(order: RiderOrder, action: () => Promise<unknown>, doneMessage: string) {
    setBusyId(order._id);
    setError(null);
    setMessage(null);

    try {
      await action();
      setMessage(doneMessage);
      await wait(800);
      await loadOrders(position);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the delivery.');
    } finally {
      setBusyId(null);
    }
  }

  const available = orders.filter((order) => order.status === 'ready_for_rider' && !order.riderId);
  const mine = orders.filter((order) => order.status === 'rider_assigned' || order.status === 'picked_up');

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className={pageTitleClass}>Deliveries</h1>
          <p className={subtitleClass}>Take an order and deliver it to the customer.</p>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => void loadOrders(position)}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <p className={`${subtitleClass} mb-4`}>
        Available orders are shown within 50 km of your location.
      </p>

      {error && <div className={errorAlertClass}>{error}</div>}
      {message && <div className={successAlertClass}>{message}</div>}

      {loading ? (
        <p className={subtitleClass}>Loading deliveries...</p>
      ) : (
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="mb-3 text-xl font-bold text-slate-900">My deliveries</h2>
            {mine.length === 0 ? (
              <div className={emptyStateClass}>You have no active deliveries.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {mine.map((order) => (
                  <div key={order._id} className={`${cardClass} p-4 sm:p-5`}>
                    <OrderDetails order={order} />
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {order.status === 'rider_assigned' && (
                        <>
                          <button
                            type="button"
                            className={primaryButtonClass}
                            disabled={busyId === order._id}
                            onClick={() =>
                              void runAction(
                                order,
                                () => pickUpRiderOrderRequest(order._id),
                                'Order marked as picked up.',
                              )
                            }
                          >
                            {busyId === order._id ? 'Saving...' : 'Picked up'}
                          </button>
                          <button
                            type="button"
                            className={secondaryButtonClass}
                            disabled={busyId === order._id}
                            onClick={() =>
                              void runAction(
                                order,
                                () => cancelRiderOrderRequest(order._id),
                                'Delivery cancelled. The order is back in the list.',
                              )
                            }
                          >
                            Cancel delivery
                          </button>
                        </>
                      )}
                      {order.status === 'picked_up' && (
                        <button
                          type="button"
                          className={primaryButtonClass}
                          disabled={busyId === order._id}
                          onClick={() =>
                            void runAction(
                              order,
                              () => deliverRiderOrderRequest(order._id),
                              'Order delivered.',
                            )
                          }
                        >
                          {busyId === order._id ? 'Saving...' : 'Mark delivered'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-slate-900">Available orders</h2>
            {available.length === 0 ? (
              <div className={emptyStateClass}>No orders are ready for a rider right now.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {available.map((order) => (
                  <div key={order._id} className={`${cardClass} p-4 sm:p-5`}>
                    <OrderDetails order={order} />
                    <div className="mt-4">
                      <button
                        type="button"
                        className={primaryButtonClass}
                        disabled={busyId === order._id}
                        onClick={() =>
                          void runAction(
                            order,
                            () => assignRiderOrderRequest(order._id),
                            'Order taken. Go to the restaurant for pickup.',
                          )
                        }
                      >
                        {busyId === order._id ? 'Saving...' : 'Take order'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-slate-900">Order history</h2>
            {history.length === 0 ? (
              <div className={emptyStateClass}>You have no completed deliveries yet.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {history.map((order) => (
                  <div key={order._id} className={`${cardClass} p-4 sm:p-5`}>
                    <OrderDetails order={order} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
