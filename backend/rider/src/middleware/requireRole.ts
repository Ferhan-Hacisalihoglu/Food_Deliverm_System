import { Request, Response, NextFunction } from 'express';

function requireRole(permissions: string | string[]) {

    return (req: Request, res: Response, next: NextFunction) => {
        const authReq = req;
        const authUser = authReq.user;

        if (!authUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const requiredPermissions = Array.isArray(permissions) ? permissions : [permissions];
        const userPermissions = authUser.permissions ?? [];
        const roleName = authUser.roleName?.toLowerCase();

        const allowed = requiredPermissions.some(permission =>
            userPermissions.includes(permission) ||
            roleName === permission.toLowerCase()
        );

        if (!allowed) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        return next();
    }
}

export default requireRole;
