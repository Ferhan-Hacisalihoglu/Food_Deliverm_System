import { Request, Response } from 'express';
import { JsonWebTokenError } from 'jsonwebtoken';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from '../../lib/token';
import { renewSession } from '../../lib/session';
import { advanceTokenVersion, normalizeTokenVersion } from '../../lib/tokenVersion';
import { refreshCookieOptions } from './auth.helpers';
import { buildAuthUserPayload } from './authUser';

export async function refreshHandler(req: Request, res: Response) {
    try {
        const token = req.cookies?.refreshToken as string | undefined;

        if (!token) {
            return res.status(401).json({ message: 'Refresh token missing' });
        }

        const payload = verifyRefreshToken(token);

        if (typeof payload.tokenVersion !== 'number') {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(401).json({ message: 'Invalid or expired refresh token' });
        }

        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        if (user.isBanned) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(403).json({ message: 'Account is banned' });
        }

        if (normalizeTokenVersion(payload.tokenVersion) !== normalizeTokenVersion(user.tokenVersion)) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(401).json({ message: 'Token has been revoked' });
        }

        const sessionActive = await renewSession(payload.sid, payload.sub);

        if (!sessionActive) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(401).json({ message: 'Session expired' });
        }

        const tokenVersion = await advanceTokenVersion(user.id);
        const role = user.role ? await Role.findById(user.role) : null;
        const roleId = user.role ? String(user.role) : '';
        const newAccessToken = createAccessToken(user.id, roleId, role?.permissions ?? [], payload.sid, tokenVersion);
        const newRefreshToken = createRefreshToken(user.id, roleId, payload.sid, tokenVersion);

        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: refreshCookieOptions.httpOnly,
            secure: refreshCookieOptions.secure,
            sameSite: refreshCookieOptions.sameSite,
            maxAge: refreshCookieOptions.maxAge
        });

        return res.status(200).json({
            message: 'Tokens refreshed successfully',
            accessToken: newAccessToken,
            user: buildAuthUserPayload(user, role)
        });
    } catch (error) {
        if (error instanceof JsonWebTokenError) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(401).json({ message: 'Invalid or expired refresh token' });
        }

        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
