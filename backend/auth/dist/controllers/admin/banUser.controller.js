"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.banUserHandler = banUserHandler;
const user_model_1 = require("../../models/user.model");
const role_model_1 = require("../../models/role.model");
async function banUserHandler(req, res) {
    try {
        const { email, isBanned } = req.params;
        if (typeof email !== 'string' || typeof isBanned !== 'string') {
            return res.status(400).json({ message: 'Email and ban status are required' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const banValue = isBanned.toLowerCase().trim();
        if (banValue !== 'true' && banValue !== 'false') {
            return res.status(400).json({ message: 'isBanned must be "true" or "false"' });
        }
        const isBannedBool = banValue === 'true';
        const user = await user_model_1.User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        const role = await role_model_1.Role.findById(user.role);
        if (role === null || role === void 0 ? void 0 : role.isSystem) {
            return res.status(403).json({ message: 'You cannot ban a user have system role' });
        }
        user.isBanned = isBannedBool;
        await user.save();
        return res.json({ message: `User ${isBanned ? 'banned' : 'unbanned'} successfully` });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
}
