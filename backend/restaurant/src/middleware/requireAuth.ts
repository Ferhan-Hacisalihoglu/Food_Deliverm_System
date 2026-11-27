import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

function requireAuth(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
        console.error('JWT_ACCESS_SECRET is not configured');
        return res.status(500).json({ message: 'Authentication is not configured' });
    }

    try {
        const token = authHeader.slice('Bearer '.length);
        const payload = jwt.verify(token, secret);

        if (typeof payload === 'string' || typeof payload.sub !== 'string') {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        req.user = {
            id: payload.sub,
            role: typeof payload.role === 'string' ? payload.role : undefined
        };

        return next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

export default requireAuth;
