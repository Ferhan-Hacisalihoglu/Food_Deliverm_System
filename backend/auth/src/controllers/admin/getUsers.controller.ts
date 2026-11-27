import { Request, Response } from 'express';
import { User } from '../../models/user.model';

export async function getUsersHandler(req: Request, res: Response) {
    try {
        const users = await User.find(
            {},
            {
                email: 1,
                role: 1,
                createdAt: 1,
            }
        ).sort({ createdAt: -1 });

        const result = users.map(user => ({
            id: user._id,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
        }));

        return res.json({ users: result });
    } catch (error) {
        console.error(error);

        res.status(500).json({ message: 'Internal server error' });
    }
}
