import { apiRequest } from './client';
import type { AdminUser, Complaint } from '../types/admin';

export function getAdminUsersRequest() {
  return apiRequest<{ users: AdminUser[] }>('/api/admin/users');
}

export function banUserRequest(email: string, isBanned: boolean) {
  return apiRequest<{ message: string }>(
    `/api/admin/users/${encodeURIComponent(email)}/ban/${isBanned}`,
    { method: 'PATCH' },
  );
}

export function getComplaintsRequest(status: 'active' | 'archived') {
  return apiRequest<{ complaints: Complaint[] }>(`/api/complaints/${status}`);
}

export function archiveComplaintRequest(complaintId: string) {
  return apiRequest<{ message: string }>(`/api/complaints/${complaintId}/archive`, {
    method: 'PATCH',
  });
}
