"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUsersHandler = getUsersHandler;
const user_model_1 = require("../../models/user.model");
async function getUsersHandler(req, res) {
    try {
        const users = await user_model_1.User.find({}, {
            email: 1,
            role: 1,
            createdAt: 1,
        }).sort({ createdAt: -1 });
        const result = users.map(user => ({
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
