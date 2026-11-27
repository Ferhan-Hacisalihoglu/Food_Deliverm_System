"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateRoleHandler = updateRoleHandler;
const role_model_1 = require("../../models/role.model");
async function updateRoleHandler(req, res) {
    try {
        const { roleId, name, description, permissions } = req.body;
        if (!roleId) {
            return res.status(400).json({ message: 'Role id is required' });
        }
        const role = await role_model_1.Role.findById(roleId);
        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }
        if (role.isSystem) {
            return res.status(403).json({ message: 'System roles cannot be updated' });
        }
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Role name cannot be empty' });
            }
            const normalizedName = name.trim().toLowerCase();
            const existingRole = await role_model_1.Role.findOne({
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
            if (permissions.some(permission => !role_model_1.SYSTEM_PERMISSIONS.includes(permission))) {
                return res.status(400).json({ message: 'Invalid permission' });
            }
            role.permissions = permissions;
        }
        await role.save();
        return res.status(200).json({
            message: 'Role updated successfully',
            role
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
