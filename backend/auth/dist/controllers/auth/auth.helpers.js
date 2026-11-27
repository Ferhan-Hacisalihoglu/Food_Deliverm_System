"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshCookieOptions = void 0;
exports.getGoogleClient = getGoogleClient;
const google_auth_library_1 = require("google-auth-library");
const isProd = process.env.NODE_ENV === 'production';
exports.refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};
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
