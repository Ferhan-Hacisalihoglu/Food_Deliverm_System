import { Request, Response } from 'express';
import { Role, SYSTEM_PERMISSIONS } from '../../models/role.model';

const ADMIN_ROLE_REQUIRED_PERMISSIONS = ['admin', 'role'];

export async function updateRoleHandler(req: Request, res: Response) {
    try {
        const { roleId, name, description, permissions } = req.body;

        if (!roleId) {
            return res.status(400).json({ message: 'Role id is required' });
        }

        const role = await Role.findById(roleId);

        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }

        if (name !== undefined) {
            if (role.isSystem) {
                return res.status(403).json({ message: 'System role names cannot be changed' });
            }

            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Role name cannot be empty' });
            }

            const normalizedName = name.trim().toLowerCase();
            const existingRole = await Role.findOne({
                name: normalizedName,
                _id: { $ne: roleId }
            });

            if (existingRole) {
                return res.status(409).json({ message: 'Role already exists' });
            }

            role.name = normalizedName;
        }

        if (description !== undefined) {
            role.description = typeof description === 'string' ? description : '';
        }

        if (permissions !== undefined) {
            if (!Array.isArray(permissions)) {
                return res.status(400).json({ message: 'Permissions must be an array' });
            }

            if (permissions.some(permission => !SYSTEM_PERMISSIONS.includes(permission))) {
                return res.status(400).json({ message: 'Invalid permission' });
            }

            const uniquePermissions = [...new Set(permissions)];

            if (
                role.name === 'admin' &&
                !ADMIN_ROLE_REQUIRED_PERMISSIONS.every(permission =>
                    uniquePermissions.includes(permission)
                )
            ) {
                return res.status(400).json({
                    message: 'Admin role must keep the admin and role permissions'
                });
            }

            role.permissions = uniquePermissions;
        }

        await role.save();

        return res.status(200).json({
            message: 'Role updated successfully',
            role
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
