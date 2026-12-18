import { Request, Response } from 'express';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';

export async function getUsersHandler(req: Request, res: Response) {
    try {
        const [users, roles] = await Promise.all([
            User.find(
                {},
                {
                    email: 1,
                    role: 1,
                    isBanned: 1,
                    createdAt: 1,
                }
            ).sort({ createdAt: -1 }),
            Role.find({})
        ]);

        const roleById = new Map(roles.map(role => [role.id, role]));

        const result = users.map(user => {
            const role = user.role ? roleById.get(String(user.role)) : undefined;

            return {
                id: user._id,
                email: user.email,
                role: user.role,
                roleName: role?.name ?? null,
                permissions: role?.permissions ?? [],
                isBanned: Boolean(user.isBanned),
                createdAt: user.createdAt,
            };
        });

        return res.json({ users: result });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
