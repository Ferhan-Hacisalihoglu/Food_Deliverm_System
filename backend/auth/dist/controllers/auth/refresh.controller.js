"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshHandler = refreshHandler;
const user_model_1 = require("../../models/user.model");
const token_1 = require("../../lib/token");
const auth_helpers_1 = require("./auth.helpers");
async function refreshHandler(req, res) {
    var _a;
    try {
        const token = (_a = req.cookies) === null || _a === void 0 ? void 0 : _a.refreshToken;
        if (!token) {
            return res.status(401).json({ message: 'Refresh token missing' });
        }
        const payload = (0, token_1.verifyRefreshToken)(token);
        const user = await user_model_1.User.findById(payload.sub);
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }
        if (user.isBanned) {
            res.clearCookie('refreshToken', { path: '/' });
            return res.status(403).json({ message: 'Account is banned' });
        }
        const roleId = String(user.role);
        const newAccessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const newRefreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        res.cookie('refreshToken', newRefreshToken, {
            httpOnly: auth_helpers_1.refreshCookieOptions.httpOnly,
            secure: auth_helpers_1.refreshCookieOptions.secure,
            sameSite: auth_helpers_1.refreshCookieOptions.sameSite,
            maxAge: auth_helpers_1.refreshCookieOptions.maxAge
        });
        return res.status(200).json({
            message: 'Tokens refreshed successfully',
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
