import { randomUUID } from 'crypto';
import { hostname } from 'os';
import { getChannel, waitForChannelDrain } from '../config/rabbitmq';
import {
    getLifecycleQueue,
    getOrderQueue,
    getPaymentQueue
} from '../config/queues';
import { getRedisClient } from '../config/redis';
import OrderOutbox from '../models/orderOutbox.model';
import { ORDER_EVENTS_REDIS_STREAM, RiderOrderEventType } from './orderQueue';

const WORKER_GROUP = 'order-event-workers';
const CONSUMER_NAME = `${hostname()}-${process.pid}-${randomUUID().slice(0, 8)}`;
const CLAIM_IDLE_MS = 60 * 1000;
const OUTBOX_LEASE_MS = 60 * 1000;
const OUTBOX_BATCH_SIZE = 25;
const OUTBOX_DEDUP_TTL_SECONDS = 60 * 60;
const OUTBOX_PENDING_KEY_PREFIX = `${ORDER_EVENTS_REDIS_STREAM}:outbox:`;
const STREAM_MAX_LENGTH = 10_000;
const STREAM_DLQ = `${ORDER_EVENTS_REDIS_STREAM}:dlq`;
const ENQUEUE_OUTBOX_EVENT_SCRIPT = `
if redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[1]) then
    redis.call('XADD', KEYS[2], 'MAXLEN', '~', '${STREAM_MAX_LENGTH}', '*', 'event', ARGV[2])
    return 1
end
return 0
`;
const riderOrderEventTypes: RiderOrderEventType[] = [
    'rider_assign',
    'rider_picked_up',
    'rider_delivered',
    'rider_cancelled',
];

type OrderEventDestination = 'lifecycle' | 'orders' | 'payment';

type RedisClient = ReturnType<typeof getRedisClient>;

interface StreamMessage {
    id: string;
    fields: Record<string, string>;
}

let consumerGroupReady = false;

function isRiderOrderEventType(value: unknown): value is RiderOrderEventType {
    return typeof value === 'string' &&
        riderOrderEventTypes.some(type => type === value);
}

interface OrderEvent {
    eventId: string;
    type: string;
    destination: OrderEventDestination;
    data: Record<string, unknown>;
}

function isOrderEventDestination(value: unknown): value is OrderEventDestination {
    return value === 'lifecycle' || value === 'orders' || value === 'payment';
}

function isOrderEvent(value: unknown): value is OrderEvent {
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

    return (
        typeof value.eventId === 'string' &&
        typeof value.type === 'string' &&
        isOrderEventDestination(value.destination) &&
        typeof value.data === 'object' &&
        value.data !== null &&
        !Array.isArray(value.data)
    );
}

function getRabbitQueue(destination: OrderEventDestination) {
    switch (destination) {
        case 'orders':
            return getOrderQueue();
        case 'payment':
            return getPaymentQueue();
        case 'lifecycle':
            return getLifecycleQueue();
    }
}

function isValidRoutedEvent(event: OrderEvent) {
    if (typeof event.data.orderId !== 'string' || !event.data.orderId) {
        return false;
    }

    switch (event.destination) {
        case 'orders':
            return isRiderOrderEventType(event.type) &&
                typeof event.data.riderId === 'string' &&
                Boolean(event.data.riderId);
        case 'payment':
            return event.type === 'payment_success';
        case 'lifecycle':
            return event.type === 'order_created' ||
                event.type === 'order_status_changed' ||
                event.type === 'payment_status_changed';
    }
}

async function ensureConsumerGroup(redis: RedisClient) {
    if (consumerGroupReady) {
        return;
    }

    try {
        await redis.xGroupCreate(ORDER_EVENTS_REDIS_STREAM, WORKER_GROUP, '0', {
            MKSTREAM: true
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        if (!message.includes('BUSYGROUP')) {
            throw error;
        }
    }

    consumerGroupReady = true;
}

async function claimStaleMessage(redis: RedisClient): Promise<StreamMessage | null> {
    const claimed = await redis.xAutoClaim(
        ORDER_EVENTS_REDIS_STREAM,
        WORKER_GROUP,
        CONSUMER_NAME,
        CLAIM_IDLE_MS,
        '0-0',
        { COUNT: 1 }
    );

    const first = claimed?.messages?.[0];

    if (!first) {
        return null;
    }

    return { id: first.id, fields: first.message };
}

async function readNewMessage(redis: RedisClient): Promise<StreamMessage | null> {
    const streams = await redis.xReadGroup(
        WORKER_GROUP,
        CONSUMER_NAME,
        { key: ORDER_EVENTS_REDIS_STREAM, id: '>' },
        {
            COUNT: 1,
            BLOCK: 5000
        }
    );

    const first = streams?.[0]?.messages?.[0];

    if (!first) {
        return null;
    }

    return { id: first.id, fields: first.message };
}

async function pushToStreamDeadLetter(redis: RedisClient, raw: string) {
    await redis.xAdd(
        STREAM_DLQ,
        '*',
        { event: raw },
        {
            TRIM: {
                strategy: 'MAXLEN',
                strategyModifier: '~',
                threshold: STREAM_MAX_LENGTH
            }
        }
    );
}

export async function enqueuePendingOrderOutboxEvents() {
    const redis = getRedisClient();

    for (let index = 0; index < OUTBOX_BATCH_SIZE; index += 1) {
        const now = new Date();
        const outboxEvent = await OrderOutbox.findOneAndUpdate(
            {
                publishedAt: { $exists: false },
                $or: [
                    { leaseUntil: { $exists: false } },
                    { leaseUntil: { $lte: now } }
                ]
            },
            {
                $set: { leaseUntil: new Date(now.getTime() + OUTBOX_LEASE_MS) },
                $inc: { attempts: 1 }
            },
            { new: true, sort: { createdAt: 1 } }
        );

        if (!outboxEvent) {
            return;
        }

        const event = {
            eventId: outboxEvent.eventId,
            type: outboxEvent.type,
            destination: outboxEvent.destination,
            data: outboxEvent.data
        };

        try {
            const queued = await redis.eval(ENQUEUE_OUTBOX_EVENT_SCRIPT, {
                keys: [
                    `${OUTBOX_PENDING_KEY_PREFIX}${outboxEvent.eventId}`,
                    ORDER_EVENTS_REDIS_STREAM
                ],
                arguments: [
                    String(OUTBOX_DEDUP_TTL_SECONDS),
                    JSON.stringify(event)
                ]
            });

            if (queued !== 1) {
                await OrderOutbox.updateOne(
                    { eventId: outboxEvent.eventId, publishedAt: { $exists: false } },
                    {
                        $set: {
                            leaseUntil: new Date(Date.now() + OUTBOX_DEDUP_TTL_SECONDS * 1000)
                        }
                    }
                );
            }
        } catch (error) {
            await OrderOutbox.updateOne(
                { eventId: outboxEvent.eventId, publishedAt: { $exists: false } },
                { $set: { leaseUntil: new Date() } }
            );
            throw error;
        }
    }
}

export async function forwardOneOrderEvent() {
    const redis = getRedisClient();
    await ensureConsumerGroup(redis);

    const message = await claimStaleMessage(redis) ?? await readNewMessage(redis);

    if (!message) {
        return false;
    }

    const raw = message.fields.event ?? '';
    let event: unknown;

    try {
        event = JSON.parse(raw);
    } catch (error) {
        console.error('Sending invalid order event from Redis stream to DLQ:', error);
        await pushToStreamDeadLetter(redis, raw);
        await redis.xAck(ORDER_EVENTS_REDIS_STREAM, WORKER_GROUP, message.id);
        return true;
    }

    if (!isOrderEvent(event) || !isValidRoutedEvent(event)) {
        console.error('Sending malformed order event from Redis stream to DLQ');
        await pushToStreamDeadLetter(redis, raw);
        await redis.xAck(ORDER_EVENTS_REDIS_STREAM, WORKER_GROUP, message.id);
        return true;
    }

    const queue = getRabbitQueue(event.destination);
    const channel = getChannel();

    if (!channel) {
        throw new Error('RabbitMQ channel is not available');
    }

    await channel.assertQueue(queue, { durable: true });
    const sent = channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify(event)),
        { persistent: true }
    );

    if (!sent) {
        await waitForChannelDrain(channel);
    }

    await channel.waitForConfirms();
    await OrderOutbox.updateOne(
        { eventId: event.eventId, publishedAt: { $exists: false } },
        {
            $set: { publishedAt: new Date() },
            $unset: { leaseUntil: 1 }
        }
    );
    await redis.del(`${OUTBOX_PENDING_KEY_PREFIX}${event.eventId}`);
    await redis.xAck(ORDER_EVENTS_REDIS_STREAM, WORKER_GROUP, message.id);

    return true;
}

export async function forwardOrderEvents() {
    while (true) {
        try {
            await enqueuePendingOrderOutboxEvents();
            await forwardOneOrderEvent();
        } catch (error) {
            console.error('Failed to forward order event; retrying:', error);
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }
}
