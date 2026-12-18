import { randomUUID } from 'crypto';
import { getRedisClient } from '../config/redis';

const SESSION_IDLE_TTL_SECONDS = 7 * 24 * 60 * 60;
const SESSION_ABSOLUTE_TTL_SECONDS = 30 * 24 * 60 * 60;

interface SessionData {
    userId: string;
    createdAt: number;
}

function getSessionKey(sessionId: string) {
    return `auth:session:${sessionId}`;
}

function getUserSessionsKey(userId: string) {
    return `auth:user-sessions:${userId}`;
}

function parseSession(raw: string | null | undefined): SessionData | null {
    if (!raw) {
        return null;
    }

    try {
        const parsed = JSON.parse(raw) as Partial<SessionData>;

        if (typeof parsed.userId === 'string' && typeof parsed.createdAt === 'number') {
            return { userId: parsed.userId, createdAt: parsed.createdAt };
        }
    } catch {
        // Support legacy sessions stored as a plain user id.
    }

    return { userId: raw, createdAt: Date.now() };
}

function isSessionExpired(session: SessionData) {
    return Date.now() - session.createdAt >= SESSION_ABSOLUTE_TTL_SECONDS * 1000;
}

export async function createSession(userId: string) {
    const sessionId = randomUUID();
    const redis = getRedisClient();
    const session: SessionData = { userId, createdAt: Date.now() };

    await redis.set(getSessionKey(sessionId), JSON.stringify(session), {
        EX: SESSION_IDLE_TTL_SECONDS,
    });
    await redis.sAdd(getUserSessionsKey(userId), sessionId);
    await redis.expire(getUserSessionsKey(userId), SESSION_ABSOLUTE_TTL_SECONDS);

    return sessionId;
}

export async function isSessionActive(sessionId: string, userId: string) {
    const session = parseSession(await getRedisClient().get(getSessionKey(sessionId)));
    return Boolean(session && session.userId === userId && !isSessionExpired(session));
}

export async function renewSession(sessionId: string, userId: string) {
    const redis = getRedisClient();
    const session = parseSession(await redis.get(getSessionKey(sessionId)));

    if (!session || session.userId !== userId || isSessionExpired(session)) {
        return false;
    }

    const result = await redis.set(getSessionKey(sessionId), JSON.stringify(session), {
        EX: SESSION_IDLE_TTL_SECONDS,
        XX: true,
    });

    return result === 'OK';
}

export async function deleteSession(sessionId: string) {
    const redis = getRedisClient();
    const session = parseSession(await redis.get(getSessionKey(sessionId)));

    await redis.del(getSessionKey(sessionId));

    if (session) {
        await redis.sRem(getUserSessionsKey(session.userId), sessionId);
    }
}

export async function deleteAllUserSessions(userId: string) {
    const redis = getRedisClient();
    const sessionIds = await redis.sMembers(getUserSessionsKey(userId));

    for (const sessionId of sessionIds) {
        await redis.del(getSessionKey(sessionId));
    }

    await redis.del(getUserSessionsKey(userId));
}
