import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { User } from '../src/models/user.model';
import { Role } from '../src/models/role.model';
import { checkPassword, hashPassword } from '../src/lib/hash';
import {
    createAccessToken,
    createRefreshToken,
    verifyAccessToken,
    verifyRefreshToken
} from '../src/lib/token';
import { createSession, deleteSession, isSessionActive, renewSession } from '../src/lib/session';
import { getGoogleClient } from '../src/controllers/auth/auth.helpers';
import { registerHandler } from '../src/controllers/auth/register.controller';
import { loginHandler } from '../src/controllers/auth/login.controller';
import { refreshHandler } from '../src/controllers/auth/refresh.controller';
import { logoutHandler } from '../src/controllers/auth/logout.controller';
import { forgotPasswordHandler } from '../src/controllers/auth/forgotPassword.controller';
import { resetPasswordHandler } from '../src/controllers/auth/resetPassword.controller';
import { googleAuthStartHandler } from '../src/controllers/auth/googleAuthStart.controller';
import { googleAuthCallbackHandler } from '../src/controllers/auth/googleAuthCallback.controller';
import requireAuth from '../src/middleware/requireAuth';
import { Request, Response } from 'express';
import crypto from 'crypto';
import { JsonWebTokenError } from 'jsonwebtoken';

vi.mock('../src/models/user.model', () => ({
    User: {
        findOne: vi.fn(),
        findById: vi.fn(),
        create: vi.fn()
    }
}));

vi.mock('../src/models/role.model', () => ({
    Role: {
        findOne: vi.fn(),
        findById: vi.fn(),
        create: vi.fn()
    }
}));

vi.mock('../src/lib/hash', () => ({
    checkPassword: vi.fn(),
    hashPassword: vi.fn()
}));

vi.mock('../src/lib/token', () => ({
    createAccessToken: vi.fn(),
    createRefreshToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    verifyRefreshToken: vi.fn()
}));

vi.mock('../src/lib/session', () => ({
    createSession: vi.fn(),
    deleteSession: vi.fn(),
    isSessionActive: vi.fn(),
    renewSession: vi.fn()
}));

vi.mock('../src/controllers/auth/auth.helpers', () => ({
    refreshCookieOptions: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000
    },
    getGoogleClient: vi.fn()
}));

const googleClient = {
    generateAuthUrl: vi.fn(),
    getToken: vi.fn(),
    verifyIdToken: vi.fn()
};

function createRequest(values: Record<string, unknown> = {}) {
    return {
        body: {},
        cookies: {},
        params: {},
        query: {},
        ...values
    } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        cookie: vi.fn().mockReturnThis(),
        clearCookie: vi.fn().mockReturnThis(),
        redirect: vi.fn().mockReturnThis()
    } as unknown as Response;
}

const originalAppUrl = process.env.APP_URL;

afterEach(() => {
    if (originalAppUrl === undefined) {
        delete process.env.APP_URL;
    } else {
        process.env.APP_URL = originalAppUrl;
    }
});

beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(User.findOne).mockResolvedValue(null as never);
    vi.mocked(User.findById).mockResolvedValue(null as never);
    vi.mocked(User.create).mockResolvedValue(null as never);
    vi.mocked(Role.findOne).mockResolvedValue(null as never);
    vi.mocked(Role.findById).mockResolvedValue({ permissions: [] } as never);
    vi.mocked(Role.create).mockResolvedValue(null as never);

    vi.mocked(hashPassword).mockResolvedValue('hashed-password');
    vi.mocked(checkPassword).mockResolvedValue(true);
    vi.mocked(createAccessToken).mockReturnValue('access-token' as never);
    vi.mocked(createRefreshToken).mockReturnValue('refresh-token' as never);
    vi.mocked(verifyAccessToken).mockReturnValue({
        sub: 'user-id',
        role: 'role-id',
        sid: 'session-id'
    } as never);
    vi.mocked(verifyRefreshToken).mockReturnValue({ sub: 'user-id', sid: 'session-id' } as never);
    vi.mocked(createSession).mockResolvedValue('session-id');
    vi.mocked(deleteSession).mockResolvedValue(undefined);
    vi.mocked(isSessionActive).mockResolvedValue(true);
    vi.mocked(renewSession).mockResolvedValue(true);

    vi.mocked(getGoogleClient).mockReturnValue(googleClient as never);
    googleClient.generateAuthUrl.mockReturnValue('https://google.example/auth');
    googleClient.getToken.mockResolvedValue({
        tokens: { id_token: 'google-id-token' }
    } as never);
    googleClient.verifyIdToken.mockResolvedValue({
        getPayload: () => ({ email: 'person@example.com' })
    } as never);
});

describe('registerHandler', () => {
    it('rejects invalid registration data without querying the database', async () => {
        const res = createResponse();

        await registerHandler(createRequest({ body: { email: 'invalid' } }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(User.findOne).not.toHaveBeenCalled();
    });

    it('normalizes the email and stores a hashed password', async () => {
        vi.mocked(User.create).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com'
        } as never);
        const res = createResponse();

        await registerHandler(createRequest({
            body: {
                name: 'Person',
                email: 'Person@Example.com',
                password: 'password123'
            }
        }), res);

        expect(User.findOne).toHaveBeenCalledWith({ email: 'person@example.com' });
        expect(hashPassword).toHaveBeenCalledWith('password123');
        expect(User.create).toHaveBeenCalledWith({
            email: 'person@example.com',
            passwordHash: 'hashed-password',
            name: 'Person'
        });
        expect(res.status).toHaveBeenCalledWith(201);
    });
});

describe('loginHandler', () => {
    it('does not issue tokens to a banned account', async () => {
        vi.mocked(User.findOne).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com',
            passwordHash: 'stored-hash',
            role: 'role-id',
            isBanned: true
        } as never);
        const res = createResponse();

        await loginHandler(createRequest({
            body: { email: 'person@example.com', password: 'password123' }
        }), res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(createAccessToken).not.toHaveBeenCalled();
        expect(res.cookie).not.toHaveBeenCalled();
    });

    it('sets a refresh cookie and returns an access token for valid credentials', async () => {
        vi.mocked(User.findOne).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com',
            passwordHash: 'stored-hash',
            role: 'role-id',
            isBanned: false
        } as never);
        vi.mocked(Role.findById).mockResolvedValue({ permissions: ['seller'] } as never);
        const res = createResponse();

        await loginHandler(createRequest({
            body: { email: 'Person@Example.com', password: 'password123' }
        }), res);

        expect(checkPassword).toHaveBeenCalledWith('password123', 'stored-hash');
        expect(createSession).toHaveBeenCalledWith('user-id');
        expect(createAccessToken).toHaveBeenCalledWith('user-id', 'role-id', ['seller'], 'session-id');
        expect(createRefreshToken).toHaveBeenCalledWith('user-id', 'role-id', 'session-id');
        expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-token', expect.any(Object));
        expect(res.status).toHaveBeenCalledWith(200);
    });
});

describe('refreshHandler', () => {
    it('returns 401 when the refresh cookie is missing', async () => {
        const res = createResponse();

        await refreshHandler(createRequest({ cookies: {} }), res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(verifyRefreshToken).not.toHaveBeenCalled();
    });

    it('rotates tokens for an active account', async () => {
        vi.mocked(User.findById).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com',
            role: 'role-id',
            isBanned: false
        } as never);
        const res = createResponse();

        await refreshHandler(createRequest({
            cookies: { refreshToken: 'old-refresh-token' }
        }), res);

        expect(verifyRefreshToken).toHaveBeenCalledWith('old-refresh-token');
        expect(renewSession).toHaveBeenCalledWith('session-id', 'user-id');
        expect(createAccessToken).toHaveBeenCalledWith('user-id', 'role-id', [], 'session-id');
        expect(createRefreshToken).toHaveBeenCalledWith('user-id', 'role-id', 'session-id');
        expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'refresh-token', expect.any(Object));
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects a refresh token whose Redis session has expired', async () => {
        vi.mocked(renewSession).mockResolvedValue(false);
        vi.mocked(User.findById).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com',
            role: 'role-id',
            isBanned: false
        } as never);
        const res = createResponse();

        await refreshHandler(createRequest({
            cookies: { refreshToken: 'expired-session-token' }
        }), res);

        expect(res.clearCookie).toHaveBeenCalledWith('refreshToken', { path: '/' });
        expect(res.status).toHaveBeenCalledWith(401);
        expect(createAccessToken).not.toHaveBeenCalled();
    });

    it('rejects and clears an invalid refresh cookie', async () => {
        vi.mocked(verifyRefreshToken).mockImplementation(() => {
            throw new JsonWebTokenError('jwt expired');
        });
        const res = createResponse();

        await refreshHandler(createRequest({
            cookies: { refreshToken: 'expired-refresh-token' }
        }), res);

        expect(res.clearCookie).toHaveBeenCalledWith('refreshToken', { path: '/' });
        expect(res.status).toHaveBeenCalledWith(401);
    });
});

describe('logoutHandler', () => {
    it('ends the session from the refresh cookie and clears it', async () => {
        const res = createResponse();

        await logoutHandler(createRequest({
            cookies: { refreshToken: 'refresh-token' }
        }), res);

        expect(deleteSession).toHaveBeenCalledWith('session-id');
        expect(res.clearCookie).toHaveBeenCalledWith('refreshToken', { path: '/' });
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('does not report logout success without an authenticated session', async () => {
        const res = createResponse();

        await logoutHandler(createRequest(), res);

        expect(deleteSession).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
    });
});

describe('forgotPasswordHandler', () => {
    it('requires an email', async () => {
        const res = createResponse();

        await forgotPasswordHandler(createRequest(), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(User.findOne).not.toHaveBeenCalled();
    });

    it('stores only a hash of the reset token and sets an expiration', async () => {
        const user: {
            resetPasswordToken?: string;
            resetPasswordExpires?: Date;
            save: ReturnType<typeof vi.fn>;
        } = { save: vi.fn().mockResolvedValue(undefined) };
        vi.mocked(User.findOne).mockResolvedValue(user as never);
        process.env.APP_URL = 'https://app.example';
        const res = createResponse();

        await forgotPasswordHandler(createRequest({
            body: { email: ' Person@Example.com ' }
        }), res);

        expect(User.findOne).toHaveBeenCalledWith({ email: 'person@example.com' });
        expect(user.resetPasswordToken).toMatch(/^[a-f0-9]{64}$/);
        expect(user.resetPasswordExpires).toBeInstanceOf(Date);
        expect(user.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });
});

describe('resetPasswordHandler', () => {
    it('updates the password and clears reset-token fields', async () => {
        const user = {
            passwordHash: 'old-hash',
            resetPasswordToken: 'token-hash',
            resetPasswordExpires: new Date(Date.now() + 60_000),
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(User.findOne).mockResolvedValue(user as never);
        vi.mocked(hashPassword).mockResolvedValue('new-hash');
        vi.mocked(checkPassword).mockResolvedValue(false);
        const res = createResponse();

        await resetPasswordHandler(createRequest({
            body: { token: 'raw-token', password: 'new-password' }
        }), res);

        const expectedHash = crypto.createHash('sha256').update('raw-token').digest('hex');
        expect(User.findOne).toHaveBeenCalledWith({
            resetPasswordToken: expectedHash,
            resetPasswordExpires: { $gt: expect.any(Date) }
        });
        expect(user.passwordHash).toBe('new-hash');
        expect(user.resetPasswordToken).toBeUndefined();
        expect(user.resetPasswordExpires).toBeUndefined();
        expect(user.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects the current password using bcrypt comparison', async () => {
        const user = {
            passwordHash: 'old-hash',
            resetPasswordToken: 'token-hash',
            resetPasswordExpires: new Date(Date.now() + 60_000),
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(User.findOne).mockResolvedValue(user as never);
        vi.mocked(checkPassword).mockResolvedValue(true);
        const res = createResponse();

        await resetPasswordHandler(createRequest({
            body: { token: 'raw-token', password: 'current-password' }
        }), res);

        expect(checkPassword).toHaveBeenCalledWith('current-password', 'old-hash');
        expect(hashPassword).not.toHaveBeenCalled();
        expect(user.save).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });
});

describe('Google authentication handlers', () => {
    it('redirects to the generated Google authorization URL', async () => {
        const res = createResponse();

        await googleAuthStartHandler(createRequest(), res);

        expect(googleClient.generateAuthUrl).toHaveBeenCalledWith(expect.objectContaining({
            access_type: 'offline',
            scope: ['openid', 'email', 'profile']
        }));
        expect(res.redirect).toHaveBeenCalledWith('https://google.example/auth');
    });

    it('rejects a callback without an authorization code', async () => {
        const res = createResponse();

        await googleAuthCallbackHandler(createRequest(), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(getGoogleClient).not.toHaveBeenCalled();
    });

    it('logs in an existing account from a verified Google identity', async () => {
        vi.mocked(User.findOne).mockResolvedValue({
            id: 'user-id',
            email: 'person@example.com',
            role: 'role-id',
            isBanned: false
        } as never);
        const res = createResponse();

        await googleAuthCallbackHandler(createRequest({
            query: { code: 'google-code' }
        }), res);

        expect(googleClient.getToken).toHaveBeenCalledWith('google-code');
        expect(googleClient.verifyIdToken).toHaveBeenCalled();
        expect(createSession).toHaveBeenCalledWith('user-id');
        expect(createAccessToken).toHaveBeenCalledWith('user-id', 'role-id', [], 'session-id');
        expect(createRefreshToken).toHaveBeenCalledWith('user-id', 'role-id', 'session-id');
        expect(res.status).toHaveBeenCalledWith(200);
    });
});

describe('requireAuth middleware', () => {
    it('rejects an access token after its Redis session is revoked', async () => {
        vi.mocked(isSessionActive).mockResolvedValue(false);
        const res = createResponse();
        const next = vi.fn();

        await requireAuth(createRequest({
            headers: { authorization: 'Bearer access-token' }
        }), res, next);

        expect(isSessionActive).toHaveBeenCalledWith('session-id', 'user-id');
        expect(User.findById).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });
});
