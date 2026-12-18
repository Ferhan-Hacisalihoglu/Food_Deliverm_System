import { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { hashPassword } from '../../lib/hash';
import { createAccessToken, createRefreshToken } from '../../lib/token';
import { createSession } from '../../lib/session';
import { advanceTokenVersion } from '../../lib/tokenVersion';
import { getGoogleClient, refreshCookieOptions } from './auth.helpers';
import { buildAuthUserPayload } from './authUser';

export async function googleAuthCallbackHandler(req: Request, res: Response) {
    const isFrontendFlow = req.query.state === 'frontend';
    const frontendUrl = (process.env.APP_URL || process.env.FRONTEND_URL?.split(',')[0] || 'http://localhost:5173')
        .trim()
        .replace(/\/+$/, '');

    const fail = (status: number, message: string) => {
        if (isFrontendFlow) {
            return res.redirect(`${frontendUrl}/login?googleError=${encodeURIComponent(message)}`);
        }

        return res.status(status).json({ message });
    };

    try {
        const code = req.query.code as string | undefined;

        if (!code) {
            return fail(400, 'Missing code in callback');
        }

        const client = getGoogleClient();
        const { tokens } = await client.getToken(code);

        if (!tokens.id_token) {
            return fail(400, 'Missing id_token in Google response');
        }

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const email = payload?.email;

        if (!email) {
            return fail(400, 'No google id_token is present');
        }

        const normalizedEmail = email.toLowerCase().trim();
        let user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            const randomPassword = crypto.randomBytes(16).toString('hex');
            const passwordHash = await hashPassword(randomPassword);
            let defaultRole = await Role.findOne({ name: 'user' });

            if (!defaultRole) {
                defaultRole = await Role.create({
                    name: 'user',
                    permissions: [],
                    isSystem: false,
                });
            }

            user = await User.create({
                email: normalizedEmail,
                passwordHash,
                role: defaultRole._id,
            });
        }

        if (user.isBanned) {
            return fail(403, 'Account is banned');
        }

        const roleId = String(user.role);
        const role = user.role ? await Role.findById(user.role) : null;
        const tokenVersion = await advanceTokenVersion(user.id);
        const sessionId = await createSession(user.id);
        const accessToken = createAccessToken(user.id, roleId, role?.permissions ?? [], sessionId, tokenVersion);
        const refreshToken = createRefreshToken(user.id, roleId, sessionId, tokenVersion);

        res.cookie('refreshToken', refreshToken, refreshCookieOptions);

        if (isFrontendFlow) {
            return res.redirect(`${frontendUrl}/auth/google/finish`);
        }

        return res.status(200).json({
            message: 'Google login successful',
            accessToken,
            user: buildAuthUserPayload(user, role)
        });
    } catch (error) {
        console.log(error);

        return fail(500, 'Internal server error');
    }
}
