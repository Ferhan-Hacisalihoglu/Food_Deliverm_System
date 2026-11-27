import { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { hashPassword } from '../../lib/hash';
import { createAccessToken, createRefreshToken } from '../../lib/token';
import { getGoogleClient, refreshCookieOptions } from './auth.helpers';

export async function googleAuthCallbackHandler(req: Request, res: Response) {
    try {
        const code = req.query.code as string | undefined;

        if (!code) {
            return res.status(400).json({ message: 'Missing code in callback' });
        }

        const client = getGoogleClient();
        const { tokens } = await client.getToken(code);

        if (!tokens.id_token) {
            return res.status(400).json({ message: 'Missing id_token in Google response' });
        }

        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const email = payload?.email;

        if (!email) {
            return res.status(400).json({ message: 'No google id_token is present' });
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
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = String(user.role);
        const role = user.role ? await Role.findById(user.role) : null;
        const accessToken = createAccessToken(user.id, roleId, role?.permissions ?? []);
        const refreshToken = createRefreshToken(user.id, roleId);

        res.cookie('refreshToken', refreshToken, refreshCookieOptions);

        return res.status(200).json({
            message: 'Google login successful',
            accessToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            }
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
