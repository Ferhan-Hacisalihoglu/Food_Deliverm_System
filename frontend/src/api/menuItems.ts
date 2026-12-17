import { apiRequest } from './client';
import type { MenuItem } from '../types/restaurant';
import type { MessageResponse } from '../types/auth';

export interface CreateMenuItemInput {
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  image: File;
}

export interface UpdateMenuItemInput {
  name: string;
  description?: string;
  price: number;
  image?: File | null;
}

export function getMenuItemsRequest(restaurantId: string) {
  return apiRequest<{ menuItems: MenuItem[] }>(`/api/menu-items/all/${restaurantId}`);
}

export function createMenuItemRequest(input: CreateMenuItemInput) {
  const body = new FormData();

  body.append('restaurantId', input.restaurantId);
  body.append('name', input.name);
  if (input.description) body.append('description', input.description);
  body.append('price', String(input.price));
  body.append('file', input.image);

  return apiRequest<{ message: string; menuItem: MenuItem }>('/api/menu-items/new', {
    method: 'POST',
    body,
  });
}

export function updateMenuItemRequest(itemId: string, input: UpdateMenuItemInput) {
  const body = new FormData();

  body.append('name', input.name);
  if (input.description !== undefined) body.append('description', input.description);
  body.append('price', String(input.price));
  if (input.image) body.append('file', input.image);

  return apiRequest<{ message: string; menuItem: MenuItem }>(`/api/menu-items/${itemId}`, {
    method: 'PUT',
    body,
  });
}

export function toggleMenuItemAvailabilityRequest(itemId: string) {
  return apiRequest<{ message: string; menuItem: MenuItem }>(`/api/menu-items/status/${itemId}`, {
    method: 'PUT',
  });
}

export function deleteMenuItemRequest(itemId: string) {
  return apiRequest<MessageResponse>(`/api/menu-items/${itemId}`, {
    method: 'DELETE',
  });
}
