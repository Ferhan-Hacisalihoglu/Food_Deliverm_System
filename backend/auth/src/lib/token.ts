import jwt from 'jsonwebtoken';

export function createAccessToken(
    userId: string,
    role: string,
    permissions: string[],
    sessionId: string,
    tokenVersion: number
) {
    const payload = { sub: userId, role, permissions, sid: sessionId, tokenVersion };

    return jwt.sign(payload, process.env.JWT_ACCESS_SECRET!, { expiresIn: '15m' });
}

export function verifyAccessToken(token: string) {
    return jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as {
        sub: string;
        role: string;
        permissions?: string[];
        sid: string;
        tokenVersion?: number;
    };
}

export function createRefreshToken(
    userId: string,
    role: string,
    sessionId: string,
    tokenVersion: number
) {
    const payload = { sub: userId, role, sid: sessionId, tokenVersion };

    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, { expiresIn: '7d' });
}

export function verifyRefreshToken(token: string) {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as {
        sub: string;
        sid: string;
        tokenVersion?: number;
    };
}