import { getChannel } from '../config/rabbitmq';
import { getRedisClient } from '../config/redis';
import { RIDER_ORDER_REDIS_QUEUE, RiderOrderEventType } from './orderQueue';

const PROCESSING_QUEUE = `${RIDER_ORDER_REDIS_QUEUE}:processing`;
const riderOrderEventTypes: RiderOrderEventType[] = [
    'rider_assign',
    'rider_picked_up',
    'rider_delivered',
    'rider_cancelled',
];

function isRiderOrderEventType(value: unknown): value is RiderOrderEventType {
    return typeof value === 'string' &&
        riderOrderEventTypes.some(type => type === value);
}

interface RiderOrderEvent {
    eventId: string;
    type: RiderOrderEventType;
    data: {
        orderId: string;
        riderId: string;
    };
}

function isRiderOrderEvent(value: unknown): value is RiderOrderEvent {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('eventId' in value) ||
        !('type' in value) ||
        !('data' in value)
    ) {
        return false;
    }

    const data = value.data;
    return (
        typeof value.eventId === 'string' &&
        isRiderOrderEventType(value.type) &&
        typeof data === 'object' &&
        data !== null &&
        'orderId' in data &&
        typeof data.orderId === 'string' &&
        'riderId' in data &&
        typeof data.riderId === 'string'
    );
}

export async function forwardOneRiderOrderEvent() {
    const redis = getRedisClient();
    let message = await redis.lIndex(PROCESSING_QUEUE, 0);

    if (message === null) {
        message = await redis.sendCommand([
            'BRPOPLPUSH',
            RIDER_ORDER_REDIS_QUEUE,
            PROCESSING_QUEUE,
            '5',
        ]) as string | null;
    }

    if (message === null) {
        return false;
    }

    let event: unknown;
    try {
        event = JSON.parse(message);
    } catch (error) {
        console.error('Discarding invalid rider order event from Redis:', error);
        await redis.lRem(PROCESSING_QUEUE, 1, message);
        return true;
    }

    if (!isRiderOrderEvent(event)) {
        console.error('Discarding malformed rider order event from Redis');
        await redis.lRem(PROCESSING_QUEUE, 1, message);
        return true;
    }

    const queue = process.env.ORDER_QUEUE;
    const channel = getChannel();
    if (!channel || !queue) {
        throw new Error('Order queue is not configured');
    }

    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify(event)),
        { persistent: true }
    );
    await channel.waitForConfirms();
    await redis.lRem(PROCESSING_QUEUE, 1, message);

    return true;
}

export async function forwardRiderOrderEvents() {
    while (true) {
        try {
            await forwardOneRiderOrderEvent();
        } catch (error) {
            console.error('Failed to forward rider order event; retrying:', error);
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}
