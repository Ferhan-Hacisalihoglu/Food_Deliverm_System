import { createClient } from 'redis';

type RedisClient = ReturnType<typeof createClient>;

let client: RedisClient | undefined;

export function getRedisClient(): RedisClient {
    if (!client) {
        client = createClient({
            url: process.env.REDIS_URL ?? 'redis://localhost:6379',
        });
        client.on('error', error => {
            console.error('Redis client error:', error);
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
