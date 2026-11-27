"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutHandler = logoutHandler;
async function logoutHandler(req, res) {
    res.clearCookie('refreshToken', { path: '/' });
    return res.status(200).json({ message: 'Logged out' });
}
