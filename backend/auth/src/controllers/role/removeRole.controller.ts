import { Request, Response } from 'express';
import { Role } from '../../models/role.model';
import { User } from '../../models/user.model';

export async function removeRoleHandler(req: Request, res: Response) {
    try {
        const { roleId } = req.body;

        if (!roleId) {
            return res.status(400).json({ message: 'Role id is required' });
        }

        const role = await Role.findById(roleId);

        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }

        if (role.isSystem) {
            return res.status(403).json({ message: 'System roles cannot be removed' });
        }

        await User.updateMany({ role: roleId }, { $unset: { role: 1 } });
        await Role.findByIdAndDelete(roleId);

        return res.status(200).json({
            message: 'Role removed successfully'
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
