import { Request, Response } from 'express';
import { registerSchema } from './auth.schema';
import { User } from '../../models/user.model';
import { hashPassword } from '../../lib/hash';

export async function registerHandler(req: Request, res: Response) {
    try {
        const result = registerSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error: result.error.flatten()
            });
        }

        const { name, email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already in use! Please try with a different email'
            });
        }

        const passwordHash = await hashPassword(password);
        const newlyCreatedUser = await User.create({
            email: normalizedEmail,
            passwordHash,
            name
        });

        return res.status(201).json({
            message: 'User registered',
            user: {
                id: newlyCreatedUser.id,
                email: newlyCreatedUser.email
            }
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
