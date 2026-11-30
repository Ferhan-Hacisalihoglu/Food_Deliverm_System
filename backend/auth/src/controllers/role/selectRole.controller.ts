import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Role } from '../../models/role.model';
import { User } from '../../models/user.model';

interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
        permissions?: string[];
    };
}

export async function selectRoleHandler(req: Request, res: Response) {
    try {
        const authUser = (req as AuthenticatedRequest).user;
        if (!authUser) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { roleId } = req.body ?? {};

        if (typeof roleId !== 'string' || !isValidObjectId(roleId)) {
            return res.status(400).json({ message: 'A valid role id is required' });
        }

        const role = await Role.findById(roleId);

        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }

        const canAssignPrivilegedRole = authUser.permissions?.includes('role') ?? false;
        if (
            !canAssignPrivilegedRole &&
            role.permissions.some(permission => permission === 'admin' || permission === 'role')
        ) {
            return res.status(403).json({ message: 'Only role managers can assign privileged roles' });
        }

        const user = await User.findById(authUser.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.role = role._id;
        await user.save();

        return res.status(200).json({
            message: 'Role selected successfully',
            user: {
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
