import { Request, Response } from 'express';
import { loginSchema } from './auth.schema';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { checkPassword } from '../../lib/hash';
import { createAccessToken, createRefreshToken } from '../../lib/token';
import { refreshCookieOptions } from './auth.helpers';

export async function loginHandler(req: Request, res: Response) {
    try {
        const result = loginSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error: result.error.flatten()
            });
        }

        const { email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        const ok = await checkPassword(password, user.passwordHash);

        if (!ok) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }

        const roleId = String(user.role);
        const role = user.role ? await Role.findById(user.role) : null;
        const newAccessToken = createAccessToken(user.id, roleId, role?.permissions ?? []);
        const newRefreshToken = createRefreshToken(user.id, roleId);

        res.cookie('refreshToken', newRefreshToken, refreshCookieOptions);

        return res.status(200).json({
            message: 'Login successful done',
            accessToken: newAccessToken,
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
