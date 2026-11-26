"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addRoleHandler = addRoleHandler;
exports.selectRoleHandler = selectRoleHandler;
exports.updateRoleHandler = updateRoleHandler;
exports.removeRoleHandler = removeRoleHandler;
const role_model_1 = require("../../models/role.model");
const user_model_1 = require("../../models/user.model");
async function addRoleHandler(req, res) {
    try {
        const { name, description, permissions, isSystem } = req.body;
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
async function selectRoleHandler(req, res) {
    try {
        const { email, roleId } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }
        if (!roleId) {
            return res.status(400).json({ message: 'Role is required' });
        }
        const role = await role_model_1.Role.findById(roleId);
        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const user = await user_model_1.User.findOne({ email: normalizedEmail });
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
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
async function updateRoleHandler(req, res) {
    try {
        const { roleId, name, description, permissions, isSystem } = req.body;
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
async function removeRoleHandler(req, res) {
    try {
        const { roleId } = req.body;
        if (!roleId) {
            return res.status(400).json({ message: 'Role id is required' });
        }
        const role = await role_model_1.Role.findById(roleId);
        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }
        if (role.isSystem) {
            return res.status(403).json({ message: 'System roles cannot be removed' });
        }
        await user_model_1.User.updateMany({ role: roleId }, { $unset: { role: 1 } });
        await role_model_1.Role.findByIdAndDelete(roleId);
        return res.status(200).json({
            message: 'Role removed successfully'
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
