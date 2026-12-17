import { Request, Response } from 'express';
import { deleteSession } from '../../lib/session';
import { verifyAccessToken, verifyRefreshToken } from '../../lib/token';

function readSessionId(req: Request): string | undefined {
    const refreshToken = req.cookies?.refreshToken as string | undefined;

    if (refreshToken) {
        try {
            return verifyRefreshToken(refreshToken).sid;
        } catch {
            // Fall back to the access token below.
        }
    }

    const authorization = req.headers?.authorization;

    if (authorization?.startsWith('Bearer ')) {
        try {
            return verifyAccessToken(authorization.slice('Bearer '.length)).sid;
        } catch {
            // No valid session token is present.
        }
    }

    return undefined;
}

export async function logoutHandler(req: Request, res: Response) {
    try {
        const sessionId = readSessionId(req);
        res.clearCookie('refreshToken', { path: '/' });

        if (!sessionId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        await deleteSession(sessionId);

        return res.status(200).json({ message: 'Logged out' });
    } catch (error) {
        console.error('Failed to end auth session:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
