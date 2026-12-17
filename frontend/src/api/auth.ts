import { apiRequest, setAccessToken } from './client';
import type {
  AuthResponse,
  AuthUser,
  ForgotPasswordResponse,
  MessageResponse,
} from '../types/auth';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export function registerRequest(input: RegisterInput) {
  return apiRequest<MessageResponse>('/api/auth/register', {
    method: 'POST',
    body: input,
    skipAuth: true,
    skipRefresh: true,
  });
}

export async function loginRequest(input: LoginInput) {
  const data = await apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: input,
    skipAuth: true,
    skipRefresh: true,
  });

  setAccessToken(data.accessToken);
  return data;
}

export function logoutRequest() {
  return apiRequest<MessageResponse>('/api/auth/logout', {
    method: 'POST',
    skipRefresh: true,
  });
}

export function forgotPasswordRequest(email: string) {
  return apiRequest<ForgotPasswordResponse>('/api/auth/forget-password', {
    method: 'POST',
    body: { email },
    skipAuth: true,
    skipRefresh: true,
  });
}

export function resetPasswordRequest(token: string, password: string) {
  return apiRequest<MessageResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: { token, password },
    skipAuth: true,
    skipRefresh: true,
  });
}

export function getMeRequest() {
  return apiRequest<{ user: AuthUser }>('/api/users/me');
}
