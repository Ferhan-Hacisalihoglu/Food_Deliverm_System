interface AuthUserSource {
    id: string;
    email: string;
    role?: unknown;
}

interface AuthRoleSource {
    name?: string | null;
    permissions?: string[];
}

export function buildAuthUserPayload(user: AuthUserSource, role: AuthRoleSource | null) {
    return {
        id: user.id,
        email: user.email,
        role: user.role,
        roleName: role?.name ?? null,
        permissions: role?.permissions ?? [],
    };
}
