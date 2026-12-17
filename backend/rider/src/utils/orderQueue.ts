import { randomUUID } from 'crypto';
import { getRedisClient } from '../config/redis';

export type RiderOrderEventType =
    | 'rider_assign'
    | 'rider_picked_up'
    | 'rider_delivered'
    | 'rider_cancelled';

export const RIDER_ORDER_REDIS_QUEUE = 'rider:order-events';

export async function enqueueRiderOrderEvent(
    type: RiderOrderEventType,
    orderId: string,
    riderId: string
) {
    if (!process.env.ORDER_QUEUE) {
        throw new Error('Order queue is not configured');
    }

    await getRedisClient().lPush(
        RIDER_ORDER_REDIS_QUEUE,
        JSON.stringify({
            eventId: randomUUID(),
            type,
            data: { orderId, riderId }
        })
    );
}
