"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.selectRoleHandler = selectRoleHandler;
const role_model_1 = require("../../models/role.model");
const user_model_1 = require("../../models/user.model");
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
