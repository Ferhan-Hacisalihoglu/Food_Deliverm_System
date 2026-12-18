import type { AuthUser } from '../types/auth';

export function hasPermission(user: AuthUser | null, permission: string) {
  if (!user) return false;

  const target = permission.toLowerCase();

  return user.permissions?.some((entry) => entry.toLowerCase() === target) === true;
}

export function hasAnyPermission(user: AuthUser | null, permissions: string[]) {
  return permissions.some((permission) => hasPermission(user, permission));
}
