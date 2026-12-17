import { apiRequest } from './client';
import type { Order, OrderStatus } from '../types/order';

export function createOrderRequest(addressId: string) {
  return apiRequest<{ message: string; order: Order }>('/api/orders', {
    method: 'POST',
    body: { addressId },
  });
}

export function getMyOrdersRequest() {
  return apiRequest<{ orders: Order[] }>('/api/orders/mine');
}

export function getRestaurantOrdersRequest(restaurantId: string) {
  return apiRequest<{ orders: Order[] }>(`/api/orders/restaurant/${restaurantId}`);
}

export function updateOrderStatusRequest(orderId: string, status: OrderStatus) {
  return apiRequest<{ order: Order }>(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    body: { status },
  });
}
