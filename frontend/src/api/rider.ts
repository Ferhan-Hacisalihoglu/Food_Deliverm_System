import { apiRequest } from './client';
import type { RiderOrder } from '../types/order';

export function getRiderOrdersRequest(latitude?: number, longitude?: number) {
  const query =
    latitude !== undefined && longitude !== undefined
      ? `?${new URLSearchParams({
          latitude: String(latitude),
          longitude: String(longitude),
        }).toString()}`
      : '';

  return apiRequest<{ orders: RiderOrder[] }>(`/api/rider/orders${query}`);
}

export function getRiderOrderHistoryRequest() {
  return apiRequest<{ orders: RiderOrder[] }>('/api/rider/orders/history');
}

export function assignRiderOrderRequest(orderId: string) {
  return apiRequest<{ message: string }>(`/api/rider/orders/${orderId}/assign`, {
    method: 'PATCH',
  });
}

export function pickUpRiderOrderRequest(orderId: string) {
  return apiRequest<{ message: string }>(`/api/rider/orders/${orderId}/picked-up`, {
    method: 'PATCH',
  });
}

export function deliverRiderOrderRequest(orderId: string) {
  return apiRequest<{ message: string }>(`/api/rider/orders/${orderId}/delivered`, {
    method: 'PATCH',
  });
}

export function cancelRiderOrderRequest(orderId: string) {
  return apiRequest<{ message: string }>(`/api/rider/orders/${orderId}/cancel`, {
    method: 'PATCH',
  });
}
