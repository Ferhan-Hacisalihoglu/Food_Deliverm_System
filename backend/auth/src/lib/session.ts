import { randomUUID } from 'crypto';
import { getRedisClient } from '../config/redis';

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

function getSessionKey(sessionId: string) {
    return `auth:session:${sessionId}`;
}

export async function createSession(userId: string) {
    const sessionId = randomUUID();

    await getRedisClient().set(getSessionKey(sessionId), userId, {
        EX: SESSION_TTL_SECONDS,
    });

    return sessionId;
}

export async function isSessionActive(sessionId: string, userId: string) {
    const sessionUserId = await getRedisClient().get(getSessionKey(sessionId));
    return sessionUserId === userId;
}

export async function renewSession(sessionId: string, userId: string) {
    const result = await getRedisClient().set(getSessionKey(sessionId), userId, {
        EX: SESSION_TTL_SECONDS,
        XX: true,
    });

    return result === 'OK';
}

export async function deleteSession(sessionId: string) {
    await getRedisClient().del(getSessionKey(sessionId));
}
