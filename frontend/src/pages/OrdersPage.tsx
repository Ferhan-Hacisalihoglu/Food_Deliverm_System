import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ApiError } from '../api/client';
import { createComplaintRequest } from '../api/complaints';
import { getMyOrdersRequest } from '../api/orders';
import { LIMITS, sanitizeText } from '../lib/validation';
import type { Order, OrderStatus, PaymentStatus } from '../types/order';
import {
  badgeBaseClass,
  badgeClosedClass,
  badgeOpenClass,
  cardClass,
  emptyStateClass,
  errorAlertClass,
  formClass,
  formLabelClass,
  inputClass,
  itemMetaClass,
  pageTitleClass,
  panelClass,
  primaryButtonClass,
  secondaryButtonClass,
  smallSecondaryButtonClass,
  subtitleClass,
  successAlertClass,
} from '../ui';

const statusLabels: Record<OrderStatus, string> = {
  placed: 'Placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_rider: 'Ready for rider',
  rider_assigned: 'Rider assigned',
  picked_up: 'Picked up',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const paymentLabels: Record<PaymentStatus, string> = {
  pending: 'Payment pending',
  paid: 'Paid',
  failed: 'Payment failed',
};

function statusBadgeClass(status: OrderStatus) {
  if (status === 'cancelled') return badgeClosedClass;
  if (status === 'delivered') return `${badgeBaseClass} bg-green-100 text-green-800`;
  return `${badgeBaseClass} bg-amber-100 text-amber-900`;
}

function isPastOrder(status: OrderStatus) {
  return status === 'delivered' || status === 'cancelled';
}

function OrderCard({
  order,
  onReport,
}: {
  order: Order;
  onReport?: (order: Order) => void;
}) {
  return (
    <div className={`${cardClass} p-4 sm:p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{order.restaurantName}</h2>
          <p className={itemMetaClass}>{new Date(order.createdAt).toLocaleString()}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className={statusBadgeClass(order.status)}>
            {statusLabels[order.status] ?? order.status}
          </span>
          <span className={order.paymentStatus === 'paid' ? badgeOpenClass : badgeClosedClass}>
            {paymentLabels[order.paymentStatus] ?? order.paymentStatus}
          </span>
        </div>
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
          Deliver to: {sanitizeText(order.deliveryAddress.formattedAddress, LIMITS.address)}
        </span>
        <span className="whitespace-nowrap">
          Subtotal ${Number(order.subTotal).toFixed(2)} · Delivery $
          {Number(order.deliveryFee).toFixed(2)} ·{' '}
          <strong className="text-slate-900">
            Total ${Number(order.totalAmount).toFixed(2)}
          </strong>
        </span>
      </div>

      {onReport && isPastOrder(order.status) && (
        <div className="mt-4">
          <button
            type="button"
            className={smallSecondaryButtonClass}
            onClick={() => onReport(order)}
          >
            Report order
          </button>
        </div>
      )}
    </div>
  );
}

export function OrdersPage() {
  const location = useLocation();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(
    (location.state as { message?: string } | null)?.message ?? null,
  );
  const [reportOrderId, setReportOrderId] = useState<string | null>(null);
  const [reportTitle, setReportTitle] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSaving, setReportSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getMyOrdersRequest();

        if (!active) return;

        setOrders(data.orders);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof ApiError ? err.message : 'Could not load your orders. Please try again.',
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

  function openReport(order: Order) {
    setReportOrderId(order._id);
    setReportTitle('');
    setReportDescription('');
    setReportError(null);
    setMessage(null);
  }

  function closeReport() {
    setReportOrderId(null);
    setReportError(null);
  }

  async function handleReportSubmit(event: FormEvent) {
    event.preventDefault();
    setReportError(null);

    if (!reportOrderId) return;

    const title = reportTitle.trim();
    const description = reportDescription.trim();

    if (!title) {
      setReportError('Please enter a title.');
      return;
    }

    if (!description) {
      setReportError('Please enter a description.');
      return;
    }

    setReportSaving(true);

    try {
      await createComplaintRequest({ orderId: reportOrderId, title, description });
      setMessage('Your complaint was sent to the admin.');
      setReportOrderId(null);
      setReportTitle('');
      setReportDescription('');
    } catch (err) {
      setReportError(err instanceof ApiError ? err.message : 'Could not send the complaint.');
    } finally {
      setReportSaving(false);
    }
  }

  const activeOrders = orders.filter((order) => !isPastOrder(order.status));
  const pastOrders = orders.filter((order) => isPastOrder(order.status));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className={pageTitleClass}>My orders</h1>
        <p className={subtitleClass}>Track your orders and payment status.</p>
      </div>

      {message && <div className={successAlertClass}>{message}</div>}
      {error && <div className={errorAlertClass}>{error}</div>}

      {reportOrderId && (
        <div className={panelClass}>
          <h2 className="mb-1 text-xl font-bold text-slate-900">Report this order</h2>
          <p className={`${subtitleClass} mb-4`}>
            Tell the admin what went wrong with the restaurant or the rider.
          </p>
          {reportError && <div className={errorAlertClass}>{reportError}</div>}
          <form className={formClass} onSubmit={handleReportSubmit} noValidate>
            <label className={formLabelClass}>
              Title
              <input
                className={inputClass}
                type="text"
                value={reportTitle}
                onChange={(event) => setReportTitle(event.target.value)}
                placeholder="Short summary"
                maxLength={120}
                required
              />
            </label>
            <label className={formLabelClass}>
              Description
              <textarea
                className={inputClass}
                value={reportDescription}
                onChange={(event) => setReportDescription(event.target.value)}
                placeholder="What happened?"
                maxLength={1000}
                rows={4}
                required
              />
            </label>
            <div className="flex flex-wrap gap-2.5">
              <button type="submit" className={primaryButtonClass} disabled={reportSaving}>
                {reportSaving ? 'Sending...' : 'Send complaint'}
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={closeReport}
                disabled={reportSaving}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <p className={subtitleClass}>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className={emptyStateClass}>
          <p className="mb-3">You have no orders yet.</p>
          <Link to="/" className={primaryButtonClass}>
            Browse restaurants
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="mb-3 text-xl font-bold text-slate-900">Active orders</h2>
            {activeOrders.length === 0 ? (
              <div className={emptyStateClass}>You have no active orders.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {activeOrders.map((order) => (
                  <OrderCard key={order._id} order={order} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-xl font-bold text-slate-900">Order history</h2>
            {pastOrders.length === 0 ? (
              <div className={emptyStateClass}>You have no past orders yet.</div>
            ) : (
              <div className="flex flex-col gap-4">
                {pastOrders.map((order) => (
                  <OrderCard key={order._id} order={order} onReport={openReport} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
