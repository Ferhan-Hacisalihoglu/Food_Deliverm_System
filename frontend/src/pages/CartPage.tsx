import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { getAddressesRequest } from '../api/address';
import {
  clearCartRequest,
  decrementCartItemRequest,
  getCartRequest,
  incrementCartItemRequest,
  removeCartItemRequest,
} from '../api/cart';
import { createOrderRequest } from '../api/orders';
import { AlertToast } from '../components/Toaster';
import { useAuth } from '../context/AuthContext';
import { LIMITS, safeImageUrl, sanitizeText } from '../lib/validation';
import type { Address, CartItem } from '../types/order';
import {
  cardClass,
  dangerButtonClass,
  emptyStateClass,
  itemMetaClass,
  pageTitleClass,
  panelClass,
  primaryButtonClass,
  secondaryButtonClass,
  subtitleClass,
  textLinkClass,
} from '../ui';

const FREE_DELIVERY_THRESHOLD = 100;
const DELIVERY_FEE = 10;

export function CartPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;

    try {
      const [cartData, addressData] = await Promise.all([
        getCartRequest(),
        getAddressesRequest(user.id),
      ]);
      setCartItems(cartData.cartItems);
      setAddresses(addressData.addresses);
      setSelectedAddressId((current) => {
        if (current && addressData.addresses.some((item) => item._id === current)) {
          return current;
        }
        return addressData.addresses[0]?._id ?? '';
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Could not load your cart. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const subTotal = cartItems.reduce(
    (total, item) => total + Number(item.itemId?.price ?? 0) * item.quantity,
    0,
  );
  const deliveryFee = cartItems.length > 0 && subTotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  const total = subTotal + deliveryFee;
  const restaurantName = cartItems[0]?.restaurantId?.name;

  async function handleIncrement(item: CartItem) {
    setError(null);
    setMessage(null);

    try {
      await incrementCartItemRequest(item.itemId._id);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update quantity.');
    }
  }

  async function handleDecrement(item: CartItem) {
    setError(null);
    setMessage(null);

    try {
      await decrementCartItemRequest(item.itemId._id);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update quantity.');
    }
  }

  async function handleRemove(item: CartItem) {
    setError(null);
    setMessage(null);

    try {
      await removeCartItemRequest(item.itemId._id);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove item.');
    }
  }

  async function handleClear() {
    setError(null);
    setMessage(null);

    try {
      await clearCartRequest();
      setCartItems([]);
      setMessage('Cart cleared.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not clear cart.');
    }
  }

  async function handlePlaceOrder() {
    setError(null);
    setMessage(null);

    if (!selectedAddressId) {
      setError('Select a delivery address first.');
      return;
    }

    setBusy(true);

    try {
      await createOrderRequest(selectedAddressId);
      navigate('/orders', { state: { message: 'Order placed successfully.' } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not place order. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className={subtitleClass}>Loading cart...</p>;
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className={pageTitleClass}>My cart</h1>
        <p className={subtitleClass}>
          {restaurantName ? `Items from ${restaurantName}` : 'Your cart is empty.'}
        </p>
      </div>

      <AlertToast type="error" message={error} />
      <AlertToast type="success" message={message} />

      {cartItems.length === 0 ? (
        <div className={emptyStateClass}>
          <p className="mb-3">Your cart is empty.</p>
          <Link to="/" className={primaryButtonClass}>
            Browse restaurants
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div className="flex flex-col gap-4">
            {cartItems.map((item) => (
              <div key={item._id} className={`${cardClass} flex gap-3 p-3 sm:gap-4 sm:p-4`}>
                <img
                  src={safeImageUrl(item.itemId?.image)}
                  alt={item.itemId?.name ?? 'Menu item'}
                  className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-cover sm:h-24 sm:w-24"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-[17px] font-bold text-slate-900">
                      {item.itemId?.name ?? 'Item'}
                    </h3>
                    <span className="font-bold whitespace-nowrap text-red-600">
                      ${(Number(item.itemId?.price ?? 0) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                  <p className={itemMetaClass}>${Number(item.itemId?.price ?? 0).toFixed(2)} each</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className={`${secondaryButtonClass} min-w-9 px-3 py-1.5 text-sm sm:px-3 sm:py-1.5 sm:text-base`}
                        onClick={() => void handleDecrement(item)}
                        aria-label={`Decrease quantity of ${item.itemId?.name ?? 'item'}`}
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        className={`${secondaryButtonClass} min-w-9 px-3 py-1.5 text-sm sm:px-3 sm:py-1.5 sm:text-base`}
                        onClick={() => void handleIncrement(item)}
                        aria-label={`Increase quantity of ${item.itemId?.name ?? 'item'}`}
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      className="text-sm font-semibold text-red-600 hover:underline"
                      onClick={() => void handleRemove(item)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div>
              <button
                type="button"
                className={dangerButtonClass}
                onClick={() => void handleClear()}
                disabled={busy}
              >
                Clear cart
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className={`${panelClass} p-4 sm:p-6`}>
              <h2 className="mb-3 text-lg font-bold text-slate-900">Summary</h2>
              <div className="flex justify-between text-sm text-slate-600">
                <span>Subtotal</span>
                <span>${subTotal.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex justify-between text-sm text-slate-600">
                <span>Delivery fee</span>
                <span>{deliveryFee === 0 ? 'Free' : `$${deliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="mt-3 flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <p className={`${itemMetaClass} mt-2`}>
                Free delivery on orders over ${FREE_DELIVERY_THRESHOLD}.
              </p>
            </div>

            <div className={`${panelClass} p-4 sm:p-6`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">Delivery address</h2>
                <Link to="/addresses" className="text-sm font-semibold text-red-600 hover:underline">
                  Manage addresses
                </Link>
              </div>

              {addresses.length === 0 && (
                <p className={subtitleClass}>
                  No saved addresses. Add one in{' '}
                  <Link to="/addresses" className={textLinkClass}>
                    My addresses
                  </Link>
                  .
                </p>
              )}

              {addresses.length > 0 && (
                <div className="flex flex-col gap-2">
                  {addresses.map((address) => (
                    <label
                      key={address._id}
                      className={`flex cursor-pointer gap-3 rounded-xl border p-3 text-sm transition ${
                        selectedAddressId === address._id
                          ? 'border-red-600 bg-red-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        value={address._id}
                        checked={selectedAddressId === address._id}
                        onChange={() => setSelectedAddressId(address._id)}
                        className="mt-1 accent-red-600"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="font-semibold text-slate-900">
                          {sanitizeText(address.formatAddress, LIMITS.address)}
                        </span>
                        <span className={itemMetaClass}>Mobile: {address.mobile}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <button
                type="button"
                className={`${primaryButtonClass} mt-4 w-full`}
                onClick={() => void handlePlaceOrder()}
                disabled={busy || !selectedAddressId}
              >
                {busy ? 'Placing order...' : `Place order · $${total.toFixed(2)}`}
              </button>
              <p className={`${itemMetaClass} mt-2`}>
                <Link to="/" className={textLinkClass}>
                  Add more items
                </Link>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
