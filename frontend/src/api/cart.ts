import { apiRequest } from './client';
import type { CartItem } from '../types/order';
import type { MessageResponse } from '../types/auth';

export function getCartRequest() {
  return apiRequest<{ cartItems: CartItem[] }>('/api/cart');
}

export function addToCartRequest(itemId: string, restaurantId: string, quantity = 1) {
  return apiRequest<{ message: string; cartItem: unknown }>('/api/cart', {
    method: 'POST',
    body: { itemId, restaurantId, quantity },
  });
}

export function incrementCartItemRequest(itemId: string) {
  return apiRequest<{ cartItem: { quantity: number } }>(`/api/cart/${itemId}/increment`, {
    method: 'PATCH',
  });
}

export function decrementCartItemRequest(itemId: string) {
  return apiRequest<{ cartItem: { quantity: number } | null }>(`/api/cart/${itemId}/decrement`, {
    method: 'PATCH',
  });
}

export function removeCartItemRequest(itemId: string) {
  return apiRequest<MessageResponse>(`/api/cart/${itemId}`, {
    method: 'DELETE',
  });
}

export function clearCartRequest() {
  return apiRequest<{ message: string; deletedCount: number }>('/api/cart', {
    method: 'DELETE',
  });
}
