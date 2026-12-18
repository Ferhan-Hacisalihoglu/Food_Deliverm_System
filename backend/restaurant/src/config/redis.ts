import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

let client: RedisClient | undefined;

export function getRedisClient(): RedisClient {
    if (!client) {
        client = createClient({
            url: process.env.REDIS_URL ?? 'redis://localhost:6379',
            socket: {
                connectTimeout: 10_000,
                keepAlive: true,
                reconnectStrategy: retries => Math.min(retries * 100, 3_000)
            },
            disableOfflineQueue: true
        });
        client.on('error', error => {
            console.error('Redis client error:', error);
        });
        client.on('reconnecting', () => {
            console.warn('Redis client reconnecting');
        });
    }

    return client;
}

export async function connectRedis() {
    const redis = getRedisClient();

    if (!redis.isOpen) {
        await redis.connect();
    }
}
