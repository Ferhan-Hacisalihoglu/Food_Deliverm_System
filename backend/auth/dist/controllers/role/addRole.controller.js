"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addRoleHandler = addRoleHandler;
const role_model_1 = require("../../models/role.model");
async function addRoleHandler(req, res) {
    try {
        const { name, description, permissions } = req.body;
        if (!name || typeof name !== 'string') {
            return res.status(400).json({ message: 'Role name is required' });
        }
        const normalizedName = name.toLowerCase().trim();
        if (!normalizedName) {
            return res.status(400).json({ message: 'Role name is required' });
        }
        if (permissions !== undefined &&
            (!Array.isArray(permissions) ||
                permissions.some(permission => !role_model_1.SYSTEM_PERMISSIONS.includes(permission)))) {
            return res.status(400).json({ message: 'Invalid permission' });
        }
        const existingRole = await role_model_1.Role.findOne({ name: normalizedName });
        if (existingRole) {
            return res.status(409).json({ message: 'Role already exists' });
        }
        const role = await role_model_1.Role.create({
            name: normalizedName,
            description,
            permissions: Array.isArray(permissions) ? permissions : [],
            isSystem: false
        });
        return res.status(201).json({
            message: 'Role added successfully',
            role
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
