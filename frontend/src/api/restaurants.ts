import { apiRequest } from './client';
import type { Restaurant } from '../types/restaurant';
import type { MessageResponse } from '../types/auth';

export interface CreateRestaurantInput {
  name: string;
  description?: string;
  phone: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  image: File;
}

export function getNearbyRestaurantsRequest(latitude?: number, longitude?: number) {
  const params = new URLSearchParams();

  if (typeof latitude === 'number' && typeof longitude === 'number') {
    params.set('latitude', String(latitude));
    params.set('longitude', String(longitude));
  }

  const query = params.toString();

  return apiRequest<{ restaurants: Restaurant[] }>(
    `/api/restaurants/nearby${query ? `?${query}` : ''}`,
  );
}

export function getMyRestaurantsRequest() {
  return apiRequest<{ restaurants: Restaurant[] }>('/api/restaurants/my');
}

export function getRestaurantRequest(restaurantId: string) {
  return apiRequest<{ restaurant: Restaurant }>(`/api/restaurants/${restaurantId}`);
}

export function createRestaurantRequest(input: CreateRestaurantInput) {
  const body = new FormData();

  body.append('name', input.name);
  if (input.description) body.append('description', input.description);
  body.append('phone', input.phone);
  body.append(
    'autoLocation',
    JSON.stringify({
      type: 'Point',
      coordinates: [input.longitude, input.latitude],
      ...(input.formattedAddress ? { formattedAddress: input.formattedAddress } : {}),
    }),
  );
  body.append('file', input.image);

  return apiRequest<{ message: string; restaurant: Restaurant }>('/api/restaurants/new', {
    method: 'POST',
    body,
  });
}

export interface UpdateRestaurantInput {
  name: string;
  description?: string;
  phone: string;
  latitude: number;
  longitude: number;
  formattedAddress?: string;
  image?: File | null;
}

export function updateRestaurantRequest(
  restaurantId: string,
  input: UpdateRestaurantInput,
) {
  const body = new FormData();

  body.append('name', input.name);
  if (input.description) body.append('description', input.description);
  body.append('phone', input.phone);
  body.append(
    'autoLocation',
    JSON.stringify({
      type: 'Point',
      coordinates: [input.longitude, input.latitude],
      ...(input.formattedAddress ? { formattedAddress: input.formattedAddress } : {}),
    }),
  );
  if (input.image) body.append('file', input.image);

  return apiRequest<{ message: string; restaurant: Restaurant }>(
    `/api/restaurants/${restaurantId}`,
    {
      method: 'PUT',
      body,
    },
  );
}

export function updateRestaurantStatusRequest(restaurantId: string, isOpen: boolean) {
  return apiRequest<{ message: string; restaurant: Restaurant }>(
    `/api/restaurants/${restaurantId}/status`,
    {
      method: 'PATCH',
      body: { isOpen },
    },
  );
}

export function deleteRestaurantRequest(restaurantId: string) {
  return apiRequest<MessageResponse>(`/api/restaurants/${restaurantId}`, {
    method: 'DELETE',
  });
}
