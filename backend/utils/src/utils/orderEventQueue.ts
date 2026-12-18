import { randomUUID } from 'crypto';
import { getRedisClient } from '../config/redis';

export const ORDER_EVENTS_REDIS_STREAM = 'order:events';
export const ORDER_EVENTS_REDIS_QUEUE = ORDER_EVENTS_REDIS_STREAM;
const STREAM_MAX_LENGTH = 10_000;

export async function enqueueOrderEvent(
    destination: 'payment',
    type: string,
    data: Record<string, unknown>
) {
    await getRedisClient().xAdd(
        ORDER_EVENTS_REDIS_STREAM,
        '*',
        {
            event: JSON.stringify({
                eventId: randomUUID(),
                type,
                destination,
                data
            })
        },
        {
            TRIM: {
                strategy: 'MAXLEN',
                strategyModifier: '~',
                threshold: STREAM_MAX_LENGTH
            }
        }
    );
}
