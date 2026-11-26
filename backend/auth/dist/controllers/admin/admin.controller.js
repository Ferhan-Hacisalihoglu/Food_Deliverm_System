"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsersHandler = getUsersHandler;
exports.banUserHandler = banUserHandler;
const user_model_1 = require("../../models/user.model");
async function getUsersHandler(req, res) {
    try {
        const user = await user_model_1.User.find({}, {
            email: 1,
            role: 1,
            createdAt: 1,
        }).sort({ createdAt: -1 });
        const result = user.map((user) => ({
            id: user._id,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
        }));
        return res.json({ users: result });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
}
async function banUserHandler(req, res) {
    try {
        const { email, isBanned } = req.params;
        const normalizedEmail = email.toString().toLowerCase().trim();
        const user = await user_model_1.User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        const role = (Role) => user.role;
        if (role.isSystem) {
            return res.status(403).json({ message: 'You cannot ban a user have system role' });
        }
        user.isBanned = isBanned;
        await user.save();
        return res.json({ message: `User ${isBanned ? 'banned' : 'unbanned'} successfully` });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
}
