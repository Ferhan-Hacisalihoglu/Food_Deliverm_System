"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeRoleHandler = removeRoleHandler;
const role_model_1 = require("../../models/role.model");
const user_model_1 = require("../../models/user.model");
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
