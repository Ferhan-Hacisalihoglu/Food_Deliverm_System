export interface AuthUser {
  id: string;
  email: string;
  role?: string | null;
  roleName?: string | null;
  permissions?: string[];
}

export interface AuthResponse {
  message: string;
  accessToken: string;
  user: AuthUser;
}

export interface MessageResponse {
  message: string;
}

export interface ForgotPasswordResponse {
  message: string;
  resetUrl?: string;
}
