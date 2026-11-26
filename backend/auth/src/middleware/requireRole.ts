import { Request, Response, NextFunction } from 'express';


function requireRole(permissions: string) {

    return (req: Request, res: Response, next: NextFunction) => {
        const authReq = req as any;
        const authUser = authReq.user;

        if (!authUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];

        if (permissionsArray || !Array.isArray(permissionsArray) || permissionsArray.includes(permissions)) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        next();
    }
}

export default requireRole;