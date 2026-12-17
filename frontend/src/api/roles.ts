import { apiRequest } from './client';
import type { MessageResponse } from '../types/auth';

export interface RoleOption {
  _id: string;
  name: string;
  description?: string;
  permissions: string[];
  isSystem?: boolean;
}

export interface RoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
}

export function getSelectableRolesRequest() {
  return apiRequest<{ roles: RoleOption[] }>('/api/roles/selectable');
}

export function selectRoleRequest(roleId: string) {
  return apiRequest<MessageResponse>('/api/roles/select', {
    method: 'POST',
    body: { roleId },
  });
}

export function getRolesRequest() {
  return apiRequest<{ roles: RoleOption[] }>('/api/roles/roles');
}

export function addRoleRequest(input: RoleInput) {
  return apiRequest<{ message: string; role: RoleOption }>('/api/roles/add', {
    method: 'POST',
    body: input,
  });
}

export function updateRoleRequest(roleId: string, input: RoleInput) {
  return apiRequest<{ message: string; role: RoleOption }>('/api/roles/update', {
    method: 'PUT',
    body: { roleId, ...input },
  });
}

export function removeRoleRequest(roleId: string) {
  return apiRequest<MessageResponse>('/api/roles/remove', {
    method: 'DELETE',
    body: { roleId },
  });
}
