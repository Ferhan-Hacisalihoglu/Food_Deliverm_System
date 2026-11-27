import { Request, Response } from 'express';
import { Role, SYSTEM_PERMISSIONS } from '../../models/role.model';

export async function addRoleHandler(req: Request, res: Response) {
    try {
        const { name, description, permissions } = req.body;

        if (!name || typeof name !== 'string') {
            return res.status(400).json({ message: 'Role name is required' });
        }

        const normalizedName = name.toLowerCase().trim();

        if (!normalizedName) {
            return res.status(400).json({ message: 'Role name is required' });
        }

        if (
            permissions !== undefined &&
            (!Array.isArray(permissions) ||
                permissions.some(permission => !SYSTEM_PERMISSIONS.includes(permission)))
        ) {
            return res.status(400).json({ message: 'Invalid permission' });
        }

        const existingRole = await Role.findOne({ name: normalizedName });

        if (existingRole) {
            return res.status(409).json({ message: 'Role already exists' });
        }

        const role = await Role.create({
            name: normalizedName,
            description,
            permissions: Array.isArray(permissions) ? permissions : [],
            isSystem: false
        });

        return res.status(201).json({
            message: 'Role added successfully',
            role
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
