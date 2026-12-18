import { getChannel } from '../config/rabbitmq';
import { getLifecycleQueue } from '../config/queues';
import { getRedisClient } from '../config/redis';
import {
    assertQueueWithRetry,
    retryOrDeadLetter,
    sendToDeadLetterQueue
} from './queueHelpers';

const ORDER_LIFECYCLE_TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_ORDER_LIFECYCLE_EVENTS = 20;
const STORE_LIFECYCLE_EVENT_SCRIPT = `
if redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[1]) then
    redis.call('RPUSH', KEYS[2], ARGV[2])
    redis.call('LTRIM', KEYS[2], -tonumber(ARGV[3]), -1)
    redis.call('EXPIRE', KEYS[2], ARGV[1])
    return 1
end
return 0
`;

interface OrderLifecycleEvent {
    eventId: string;
    type: 'order_created' | 'order_status_changed';
    destination: 'lifecycle';
    data: {
        orderId: string;
        [key: string]: unknown;
    };
}

function isOrderLifecycleEvent(value: unknown): value is OrderLifecycleEvent {
    if (
        typeof value !== 'object' ||
        value === null ||
        !('eventId' in value) ||
        !('type' in value) ||
        !('destination' in value) ||
        !('data' in value)
    ) {
        return false;
    }

    const data = value.data;
    return (
        typeof value.eventId === 'string' &&
        (value.type === 'order_created' || value.type === 'order_status_changed') &&
        value.destination === 'lifecycle' &&
        typeof data === 'object' &&
        data !== null &&
        !Array.isArray(data) &&
        'orderId' in data &&
        typeof data.orderId === 'string' &&
        Boolean(data.orderId)
    );
}

export async function consumeOrderLifecycleEvents() {
    const channel = getChannel();
    const queue = getLifecycleQueue();

    if (!channel) {
        throw new Error('RabbitMQ channel is not available');
    }

    await assertQueueWithRetry(channel, queue);
    await channel.prefetch(10);
    await channel.consume(queue, async message => {
        if (!message) {
            return;
        }

        let event: unknown;
        try {
            event = JSON.parse(message.content.toString());
        } catch (error) {
            console.error('Sending invalid order lifecycle message to DLQ:', error);
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        if (!isOrderLifecycleEvent(event)) {
            console.error('Sending malformed order lifecycle event to DLQ');
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        try {
            const redis = getRedisClient();
            await redis.eval(STORE_LIFECYCLE_EVENT_SCRIPT, {
                keys: [
                    `order:lifecycle:event:${event.eventId}`,
                    `order:lifecycle:${event.data.orderId}`
                ],
                arguments: [
                    String(ORDER_LIFECYCLE_TTL_SECONDS),
                    JSON.stringify(event),
                    String(MAX_ORDER_LIFECYCLE_EVENTS)
                ]
            });
            channel.ack(message);
        } catch (error) {
            console.error(
                `Failed to store lifecycle event for order ${event.data.orderId}:`,
                error
            );
            await retryOrDeadLetter(channel, queue, message, error);
        }
    });

    console.log(`Consuming order lifecycle events from ${queue}`);
}
