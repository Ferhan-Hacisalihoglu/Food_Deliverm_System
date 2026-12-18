import { randomUUID } from 'crypto';
import { getRedisClient } from '../config/redis';

export type RiderOrderEventType =
    | 'rider_assign'
    | 'rider_picked_up'
    | 'rider_delivered'
    | 'rider_cancelled';

export const ORDER_EVENTS_REDIS_STREAM = 'order:events';
export const ORDER_EVENTS_REDIS_QUEUE = ORDER_EVENTS_REDIS_STREAM;
const STREAM_MAX_LENGTH = 10_000;

export async function enqueueRiderOrderEvent(
    type: RiderOrderEventType,
    orderId: string,
    riderId: string
) {
    await getRedisClient().xAdd(
        ORDER_EVENTS_REDIS_STREAM,
        '*',
        {
            event: JSON.stringify({
                eventId: randomUUID(),
                type,
                destination: 'orders',
                data: { orderId, riderId }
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
