import { getRedisClient } from '../config/redis';

const CACHE_VERSION_KEY = 'restaurants:cache:version';
const NEARBY_CACHE_TTL_SECONDS = 120;
const NEARBY_GRID_DECIMALS = 2;

async function getReadyRedis() {
    const redis = getRedisClient();

    if (!redis.isReady) {
        return null;
    }

    return redis;
}

export async function getRestaurantCacheVersion(): Promise<string> {
    try {
        const redis = await getReadyRedis();

        if (!redis) {
            return '0';
        }

        return (await redis.get(CACHE_VERSION_KEY)) ?? '0';
    } catch (error) {
        console.error('Restaurant cache version read failed', error);

        return '0';
    }
}

export async function bumpRestaurantCacheVersion(): Promise<void> {
    try {
        const redis = await getReadyRedis();

        if (!redis) {
            return;
        }

        await redis.incr(CACHE_VERSION_KEY);
    } catch (error) {
        console.error('Restaurant cache invalidation failed', error);
    }
}

export function buildNearbyCacheKey(
    version: string,
    latitude: number | null,
    longitude: number | null,
    radiusMeters?: number
) {
    if (latitude === null || longitude === null) {
        return `restaurants:nearby:v${version}:all`;
    }

    const lat = latitude.toFixed(NEARBY_GRID_DECIMALS);
    const lng = longitude.toFixed(NEARBY_GRID_DECIMALS);

    return `restaurants:nearby:v${version}:${lat}:${lng}:${radiusMeters ?? 'any'}`;
}

export async function getCachedRestaurants<T>(key: string): Promise<T[] | null> {
    try {
        const redis = await getReadyRedis();

        if (!redis) {
            return null;
        }

        const cached = await redis.get(key);

        if (!cached) {
            return null;
        }

        const parsed = JSON.parse(cached) as unknown;

        return Array.isArray(parsed) ? (parsed as T[]) : null;
    } catch (error) {
        console.error('Restaurant cache read failed', error);

        return null;
    }
}

export async function cacheRestaurants(key: string, restaurants: unknown[]): Promise<void> {
    try {
        const redis = await getReadyRedis();

        if (!redis) {
            return;
        }

        await redis.set(key, JSON.stringify(restaurants), { EX: NEARBY_CACHE_TTL_SECONDS });
    } catch (error) {
        console.error('Restaurant cache write failed', error);
    }
}
