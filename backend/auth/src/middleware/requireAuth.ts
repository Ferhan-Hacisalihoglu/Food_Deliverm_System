import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../lib/token';
import { User } from '../models/user.model';



async function requireAuth(req: Request, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const token = authHeader.split(' ')[1];

        const payload = verifyAccessToken(token);

        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const authReq = req as any;

        authReq.user = {
            id: user.id,
            email: user.email,
            role: user.role,
        }

        next();

    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
};

export default requireAuth;
