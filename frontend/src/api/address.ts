import { apiRequest } from './client';
import type { Address } from '../types/order';

export interface CreateAddressInput {
  formatAddress: string;
  mobile: string;
  latitude: number;
  longitude: number;
}

export function getAddressesRequest(userId: string) {
  return apiRequest<{ addresses: Address[] }>(`/api/address/all/${userId}`);
}

export function createAddressRequest(input: CreateAddressInput) {
  return apiRequest<{ message: string; address: Address }>('/api/address/new', {
    method: 'POST',
    body: {
      formatAddress: input.formatAddress,
      mobile: input.mobile,
      location: {
        type: 'Point',
        coordinates: [input.longitude, input.latitude],
      },
    },
  });
}
