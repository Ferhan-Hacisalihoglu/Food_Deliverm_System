import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../lib/token';
import { isSessionActive } from '../lib/session';
import { User } from '../models/user.model';
import { Role } from '../models/role.model';



async function requireAuth(req: Request, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const token = authHeader.split(' ')[1];

        const payload = verifyAccessToken(token);

        if (!payload.sid || !(await isSessionActive(payload.sid, payload.sub))) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }

        const role = user.role ? await Role.findById(user.role) : null;
        const authReq = req as any;

        authReq.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            roleName: role?.name ?? null,
            permissions: role?.permissions ?? [],
        }

        next();

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
};

export default requireAuth;
