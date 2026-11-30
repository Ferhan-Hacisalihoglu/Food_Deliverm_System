import { Request, Response } from 'express';
import { JsonWebTokenError } from 'jsonwebtoken';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { createAccessToken, createRefreshToken, verifyRefreshToken } from '../../lib/token';
import { refreshCookieOptions } from './auth.helpers';

export async function refreshHandler(req: Request, res: Response) {
    try {
        const token = req.cookies?.refreshToken as string | undefined;

        if (!token) {
            return res.status(401).json({ message: 'Refresh token missing' });
        }

        const payload = verifyRefreshToken(token);
        const user = await User.findById(payload.sub);

        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        if (user.isBanned) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = String(user.role);
        const role = user.role ? await Role.findById(user.role) : null;
        const newAccessToken = createAccessToken(user.id, roleId, role?.permissions ?? []);
        const newRefreshToken = createRefreshToken(user.id, roleId);

        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: refreshCookieOptions.httpOnly,
            secure: refreshCookieOptions.secure,
            sameSite: refreshCookieOptions.sameSite,
            maxAge: refreshCookieOptions.maxAge
        });

        return res.status(200).json({
            message: 'Tokens refreshed successfully',
            accessToken: newAccessToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            }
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
