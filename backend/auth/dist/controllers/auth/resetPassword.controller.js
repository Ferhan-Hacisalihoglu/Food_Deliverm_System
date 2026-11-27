"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordHandler = resetPasswordHandler;
const crypto_1 = __importDefault(require("crypto"));
const user_model_1 = require("../../models/user.model");
const hash_1 = require("../../lib/hash");
async function resetPasswordHandler(req, res) {
    try {
        const { token, password } = req.body;
        if (!token) {
            return res.status(400).json({ message: 'Reset token is missing' });
        }
        if (!password || password.length < 6) {
            return res.status(400).json({ message: 'Password must be atleast 6 char long' });
        }
        const tokenHash = crypto_1.default.createHash('sha256').update(token).digest('hex');
        const user = await user_model_1.User.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() }
        });
        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }
        const newPasswordHash = await (0, hash_1.hashPassword)(password);
        if (newPasswordHash === user.passwordHash) {
            return res.status(400).json({ message: 'New password cannot be same as old password' });
        }
        user.passwordHash = newPasswordHash;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();
        return res.status(200).json({ message: 'Password reset successful' });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
