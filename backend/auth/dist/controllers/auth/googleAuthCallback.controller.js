"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleAuthCallbackHandler = googleAuthCallbackHandler;
const crypto_1 = __importDefault(require("crypto"));
const user_model_1 = require("../../models/user.model");
const role_model_1 = require("../../models/role.model");
const hash_1 = require("../../lib/hash");
const token_1 = require("../../lib/token");
const auth_helpers_1 = require("./auth.helpers");
async function googleAuthCallbackHandler(req, res) {
    try {
        const code = req.query.code;
        if (!code) {
            return res.status(400).json({ message: 'Missing code in callback' });
        }
        const client = (0, auth_helpers_1.getGoogleClient)();
        const { tokens } = await client.getToken(code);
        if (!tokens.id_token) {
            return res.status(400).json({ message: 'Missing id_token in Google response' });
        }
        const ticket = await client.verifyIdToken({
            idToken: tokens.id_token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        const email = payload === null || payload === void 0 ? void 0 : payload.email;
        if (!email) {
            return res.status(400).json({ message: 'No google id_token is present' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        let user = await user_model_1.User.findOne({ email: normalizedEmail });
        if (!user) {
            const randomPassword = crypto_1.default.randomBytes(16).toString('hex');
            const passwordHash = await (0, hash_1.hashPassword)(randomPassword);
            let defaultRole = await role_model_1.Role.findOne({ name: 'user' });
            if (!defaultRole) {
                defaultRole = await role_model_1.Role.create({
                    name: 'user',
                    permissions: [],
                    isSystem: false,
                });
            }
            user = await user_model_1.User.create({
                email: normalizedEmail,
                passwordHash,
                role: defaultRole._id,
            });
        }
        if (user.isBanned) {
            return res.status(403).json({ message: 'Account is banned' });
        }
        const roleId = String(user.role);
        const accessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const refreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        res.cookie('refreshToken', refreshToken, auth_helpers_1.refreshCookieOptions);
        return res.status(200).json({
            message: 'Google login successful',
            accessToken,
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
