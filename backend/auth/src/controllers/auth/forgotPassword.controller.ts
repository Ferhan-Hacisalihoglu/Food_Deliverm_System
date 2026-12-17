import { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../../models/user.model';

const genericMessage = 'If an account with this email exists, we will send you a reset link';

export async function forgotPasswordHandler(req: Request, res: Response) {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(200).json({ message: genericMessage });
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        const isProduction = process.env.NODE_ENV === 'production';

        return res.status(200).json({
            message: genericMessage,
            ...(isProduction
                ? {}
                : { resetUrl: `${process.env.APP_URL}/auth/reset-password?token=${rawToken}` })
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
