import { Request, Response, NextFunction } from 'express';

interface AuthenticatedRequest extends Request {
    user?: {
        permissions?: string[];
    };
}

function requireRole(permissions: string | string[]) {

    return (req: Request, res: Response, next: NextFunction) => {
        const authReq = req as AuthenticatedRequest;
        const authUser = authReq.user;

        if (!authUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];
        const userPermissions = authUser.permissions ?? [];

        if (!requiredPermissions.every(permission => userPermissions.includes(permission))) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        return next();
    }
}

export default requireRole;