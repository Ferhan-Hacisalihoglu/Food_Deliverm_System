"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginHandler = loginHandler;
const auth_schema_1 = require("./auth.schema");
const user_model_1 = require("../../models/user.model");
const hash_1 = require("../../lib/hash");
const token_1 = require("../../lib/token");
const auth_helpers_1 = require("./auth.helpers");
async function loginHandler(req, res) {
    try {
        const result = auth_schema_1.loginSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error: result.error.flatten()
            });
        }
        const { email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const user = await user_model_1.User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }
        const ok = await (0, hash_1.checkPassword)(password, user.passwordHash);
        if (!ok) {
            return res.status(400).json({ message: 'Invalid password' });
        }
        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }
        const roleId = String(user.role);
        const newAccessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const newRefreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        res.cookie('refreshToken', newRefreshToken, auth_helpers_1.refreshCookieOptions);
        return res.status(200).json({
            message: 'Login successful done',
            accessToken: newAccessToken,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
            }
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
