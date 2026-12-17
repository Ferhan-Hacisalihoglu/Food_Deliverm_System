import type { AuthUser } from '../types/auth';

export function hasRole(user: AuthUser | null, role: string) {
  if (!user) return false;

  const target = role.toLowerCase();

  return (
    user.roleName?.toLowerCase() === target ||
    user.permissions?.some((permission) => permission.toLowerCase() === target) === true
  );
}
