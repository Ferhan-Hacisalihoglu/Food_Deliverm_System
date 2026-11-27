import { OAuth2Client } from 'google-auth-library';

const isProd = process.env.NODE_ENV === 'production';

export const refreshCookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function getGoogleClient() {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret) {
        throw new Error('Google client ID and secret both are missing');
    }

    return new OAuth2Client({
        clientId,
        clientSecret,
        redirectUri
    });
}
