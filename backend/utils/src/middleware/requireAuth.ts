import { NextFunction, Request, Response } from 'express';
import axios from 'axios';

interface AuthUserResponse {
    user?: {
        id?: string;
        role?: string;
        roleName?: string | null;
        permissions?: unknown;
    };
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const authServiceUrl = process.env.AUTH_SERVICE_URL;

    if (!authServiceUrl) {
        console.error('AUTH_SERVICE_URL is not configured');
        return res.status(500).json({ message: 'Authentication is not configured' });
    }

    try {
        const serviceBaseUrl = authServiceUrl.replace(/\/+$/, '');
        const userUrl = serviceBaseUrl.endsWith('/api')
            ? `${serviceBaseUrl}/users/me`
            : `${serviceBaseUrl}/api/users/me`;
        const response = await axios.get<AuthUserResponse>(userUrl, {
            headers: { Authorization: authHeader },
            timeout: 5_000
        });
        const authUser = response.data.user;

        if (!authUser || typeof authUser.id !== 'string') {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        (req as Request & { user?: unknown }).user = {
            id: authUser.id,
            role: authUser.role,
            roleName: typeof authUser.roleName === 'string' ? authUser.roleName : null,
            permissions: Array.isArray(authUser.permissions) &&
                authUser.permissions.every(permission => typeof permission === 'string')
                ? authUser.permissions
                : []
        };

        return next();
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;

            if (status === 401 || status === 403) {
                return res.status(status).json({
                    message: status === 403 ? 'Forbidden' : 'Unauthorized'
                });
            }
        }

        console.error(error);
        return res.status(503).json({ message: 'Authentication service unavailable' });
    }
}

export default requireAuth;
