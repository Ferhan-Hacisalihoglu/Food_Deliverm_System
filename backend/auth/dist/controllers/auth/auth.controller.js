"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerHandler = registerHandler;
exports.loginHandler = loginHandler;
exports.refreshHandler = refreshHandler;
exports.logoutHandler = logoutHandler;
exports.forgetPasswordHandler = forgetPasswordHandler;
exports.resetPasswordHandler = resetPasswordHandler;
exports.googleAuthStartHandler = googleAuthStartHandler;
exports.googleAuthCallbackHandler = googleAuthCallbackHandler;
const auth_schema_1 = require("./auth.schema");
const user_model_1 = require("../../models/user.model");
const role_model_1 = require("../../models/role.model");
const hash_1 = require("../../lib/hash");
const token_1 = require("../../lib/token");
const isProd = process.env.NODE_ENV === 'production';
const crypto_1 = __importDefault(require("crypto"));
const google_auth_library_1 = require("google-auth-library");
const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};
function getUserRoleId(user) {
    return user.role == null ? '' : String(user.role);
}
function getGoogleClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;
    if (!clientId || !clientSecret) {
        throw new Error('Google client ID and secret both are missing');
    }
    return new google_auth_library_1.OAuth2Client({
        clientId,
        clientSecret,
        redirectUri
    });
}
async function registerHandler(req, res) {
    try {
        const result = auth_schema_1.registerSchema.safeParse(req.body);
        if (!result.success) {
            return res.status(400).json({
                message: 'Invalid data!', error: result.error.flatten()
            });
        }
        const { name, email, password } = result.data;
        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await user_model_1.User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                message: 'Email is already in use! Please try with a different email'
            });
        }
        const passwordHash = await (0, hash_1.hashPassword)(password);
        const newlyCreatedUser = await user_model_1.User.create({
            email: normalizedEmail,
            passwordHash,
            name
        });
        return res.status(201).json({
            message: 'User registered',
            user: {
                id: newlyCreatedUser.id,
                email: newlyCreatedUser.email
            }
        });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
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
        const roleId = getUserRoleId(user);
        const newAccessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const newRefreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        const isProd = process.env.NODE_ENV;
        res.cookie("refreshToken", newRefreshToken, refreshCookieOptions);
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
        const roleId = getUserRoleId(user);
        const newAccessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const newRefreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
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
async function logoutHandler(req, res) {
    res.clearCookie("refreshToken", { path: "/" });
    return res.status(200).json({ message: 'Logged out' });
}
async function forgetPasswordHandler(req, res) {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ message: 'Email is required' });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const user = await user_model_1.User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(404).json({ message: 'If an account with this email exists, we will send you a reset link' });
        }
        const rawToken = crypto_1.default.randomBytes(32).toString('hex');
        const tokenHash = crypto_1.default.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();
        const resetUrl = `${process.env.APP_URL}/auth/reset-password?token=${rawToken}`;
        return res.status(200).json({ message: 'If an account with this email exists, we will send you a reset link', resetUrl });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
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
        const user = await user_model_1.User.findOne({ resetPasswordToken: tokenHash, resetPasswordExpires: { $gt: new Date() } });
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
async function googleAuthStartHandler(req, res) {
    try {
        const client = getGoogleClient();
        const url = client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent',
            scope: ['openid', 'email', 'profile'],
        });
        return res.redirect(url);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
async function googleAuthCallbackHandler(req, res) {
    try {
        const code = req.query.code;
        if (!code) {
            return res.status(400).json({ message: 'Missing code in callback' });
        }
        const client = getGoogleClient();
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
        const roleId = getUserRoleId(user);
        const accessToken = (0, token_1.createAccessToken)(user.id, roleId);
        const refreshToken = (0, token_1.createRefreshToken)(user.id, roleId);
        const isProd = process.env.NODE_ENV;
        res.cookie("refreshToken", refreshToken, refreshCookieOptions);
        return res.status(200).json({
            message: 'Google login successful',
            accessToken: accessToken,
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
