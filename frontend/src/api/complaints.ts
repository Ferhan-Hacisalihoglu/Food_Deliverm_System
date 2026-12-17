import { apiRequest } from './client';

export interface CreateComplaintInput {
  orderId: string;
  title: string;
  description: string;
}

export function createComplaintRequest(input: CreateComplaintInput) {
  return apiRequest<{ message: string }>('/api/complaints', {
    method: 'POST',
    body: input,
  });
}
