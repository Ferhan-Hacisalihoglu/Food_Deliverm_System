import { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../../models/user.model';
import { checkPassword, hashPassword } from '../../lib/hash';

export async function resetPasswordHandler(req: Request, res: Response) {
    try {
        const { token, password } = req.body as { token?: string, password?: string };

        if (!token) {
            return res.status(400).json({ message: 'Reset token is missing' });
        }

        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be atleast 6 char long' });
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const user = await User.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }

        if (await checkPassword(password, user.passwordHash)) {
            return res.status(400).json({ message: 'New password cannot be same as old password' });
        }

        const newPasswordHash = await hashPassword(password);
        user.passwordHash = newPasswordHash;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        return res.status(200).json({ message: 'Password reset successful' });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
