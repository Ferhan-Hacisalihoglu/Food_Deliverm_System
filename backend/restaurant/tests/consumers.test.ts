import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getChannel } from '../src/config/rabbitmq';
import Order from '../src/models/order.model';
import { consumeOrderLifecycleEvents } from '../src/consumers/lifecycle.consumer';
import { consumeRiderOrderEvents } from '../src/consumers/order.consumer';
import { consumePaymentEvents } from '../src/consumers/payment.consumer';

const mocks = vi.hoisted(() => ({
    getChannel: vi.fn(),
    getRedisClient: vi.fn(),
    updateOne: vi.fn()
}));

vi.mock('../src/config/rabbitmq', () => ({
    getChannel: mocks.getChannel
}));

vi.mock('../src/config/redis', () => ({
    getRedisClient: mocks.getRedisClient
}));

vi.mock('../src/models/order.model', () => ({
    default: { updateOne: mocks.updateOne }
}));

const channel = {
    assertQueue: vi.fn(),
    prefetch: vi.fn(),
    consume: vi.fn(),
    ack: vi.fn(),
    nack: vi.fn(),
    sendToQueue: vi.fn(),
    once: vi.fn()
};

const redis = {
    eval: vi.fn()
};

const orderId = '64b64c23fd4d8c84a8f410a1';
let consumerCallback: ((message: any) => Promise<void>) | undefined;

function createMessage(value: unknown, headers?: Record<string, unknown>) {
    return {
        content: Buffer.from(JSON.stringify(value)),
        properties: { headers }
    };
}

beforeEach(() => {
    vi.resetAllMocks();
    process.env.ORDER_QUEUE = 'rider-order-events';
    process.env.PAYMENT_QUEUE = 'payment-events';
    channel.assertQueue.mockResolvedValue(undefined);
    channel.prefetch.mockResolvedValue(undefined);
    channel.sendToQueue.mockReturnValue(true);
    channel.consume.mockImplementation(async (_queue, callback) => {
        consumerCallback = callback;
        return { consumerTag: 'consumer' } as never;
    });
    mocks.getChannel.mockReturnValue(channel);
    mocks.getRedisClient.mockReturnValue(redis);
    mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
    redis.eval.mockResolvedValue(1);
});

describe('restaurant RabbitMQ consumers', () => {
    it('declares retry and dead-letter queues for every consumer queue', async () => {
        await consumePaymentEvents();

        expect(channel.assertQueue).toHaveBeenCalledWith('payment-events', { durable: true });
        expect(channel.assertQueue).toHaveBeenCalledWith('payment-events.retry', {
            durable: true,
            arguments: {
                'x-message-ttl': 5000,
                'x-dead-letter-exchange': '',
                'x-dead-letter-routing-key': 'payment-events'
            }
        });
        expect(channel.assertQueue).toHaveBeenCalledWith('payment-events.dlq', {
            durable: true
        });
    });

    it('stores lifecycle events in Redis before acknowledging them', async () => {
        await consumeOrderLifecycleEvents();
        const event = {
            eventId: 'event-1',
            type: 'order_status_changed',
            destination: 'lifecycle',
            data: { orderId, status: 'accepted', previousStatus: 'placed' }
        };
        const message = createMessage(event);

        await consumerCallback?.(message);

        expect(channel.assertQueue).toHaveBeenCalledWith('order-lifecycle-events', {
            durable: true
        });
        expect(redis.eval).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                keys: [
                    'order:lifecycle:event:event-1',
                    `order:lifecycle:${orderId}`
                ],
                arguments: [
                    String(7 * 24 * 60 * 60),
                    JSON.stringify(event),
                    '20'
                ]
            })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('moves lifecycle events to the retry queue when Redis history storage fails', async () => {
        redis.eval.mockRejectedValue(new Error('Redis unavailable'));
        await consumeOrderLifecycleEvents();
        const message = createMessage({
            eventId: 'event-1',
            type: 'order_created',
            destination: 'lifecycle',
            data: { orderId }
        });

        await consumerCallback?.(message);

        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'order-lifecycle-events.retry',
            message.content,
            expect.objectContaining({
                persistent: true,
                headers: expect.objectContaining({ 'x-retry-count': 1 })
            })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('moves an event to the DLQ after the maximum retry count', async () => {
        redis.eval.mockRejectedValue(new Error('Redis unavailable'));
        await consumeOrderLifecycleEvents();
        const message = createMessage({
            eventId: 'event-1',
            type: 'order_created',
            destination: 'lifecycle',
            data: { orderId }
        }, { 'x-retry-count': 5 });

        await consumerCallback?.(message);

        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'order-lifecycle-events.dlq',
            message.content,
            expect.objectContaining({ persistent: true })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('marks an order paid and acknowledges a valid payment event', async () => {
        await consumePaymentEvents();
        const message = createMessage({
            type: 'payment_success',
            data: { orderId }
        });

        await consumerCallback?.(message);

        expect(channel.assertQueue).toHaveBeenCalledWith('payment-events', {
            durable: true
        });
        expect(Order.updateOne).toHaveBeenCalledWith(
            {
                _id: orderId,
                status: { $ne: 'cancelled' },
                paymentStatus: { $ne: 'paid' }
            },
            { $set: { paymentStatus: 'paid' } }
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('moves invalid payment events to the DLQ without changing an order', async () => {
        await consumePaymentEvents();
        const message = createMessage({
            type: 'payment_success',
            data: { orderId: 'invalid' }
        });

        await consumerCallback?.(message);

        expect(Order.updateOne).not.toHaveBeenCalled();
        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'payment-events.dlq',
            message.content,
            expect.objectContaining({ persistent: true })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('retries a payment event when the database update fails', async () => {
        mocks.updateOne.mockRejectedValue(new Error('database unavailable'));
        await consumePaymentEvents();
        const message = createMessage({
            type: 'payment_success',
            data: { orderId }
        });

        await consumerCallback?.(message);

        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'payment-events.retry',
            message.content,
            expect.objectContaining({
                persistent: true,
                headers: expect.objectContaining({ 'x-retry-count': 1 })
            })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('assigns a paid, ready order to the rider from a valid event', async () => {
        await consumeRiderOrderEvents();
        const message = createMessage({
            type: 'rider_assign',
            data: { orderId, riderId: 'rider-7' }
        });

        await consumerCallback?.(message);

        expect(channel.assertQueue).toHaveBeenCalledWith('rider-order-events', {
            durable: true
        });
        expect(Order.updateOne).toHaveBeenCalledWith(
            {
                _id: orderId,
                status: 'ready_for_rider',
                paymentStatus: 'paid',
                riderId: null
            },
            { $set: { riderId: 'rider-7', status: 'rider_assigned' } },
            { runValidators: true }
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('releases an assigned order when its rider cancels', async () => {
        await consumeRiderOrderEvents();
        const message = createMessage({
            type: 'rider_cancelled',
            data: { orderId, riderId: 'rider-7' }
        });

        await consumerCallback?.(message);

        expect(Order.updateOne).toHaveBeenCalledWith(
            {
                _id: orderId,
                riderId: 'rider-7',
                paymentStatus: 'paid',
                status: 'rider_assigned'
            },
            { $set: { riderId: null, status: 'ready_for_rider' } },
            { runValidators: true }
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('marks an assigned order delivered from a rider event', async () => {
        await consumeRiderOrderEvents();
        const message = createMessage({
            type: 'rider_delivered',
            data: { orderId, riderId: 'rider-7' }
        });

        await consumerCallback?.(message);

        expect(Order.updateOne).toHaveBeenCalledWith(
            {
                _id: orderId,
                riderId: 'rider-7',
                paymentStatus: 'paid',
                status: { $in: ['rider_assigned', 'picked_up'] }
            },
            { $set: { status: 'delivered' } },
            { runValidators: true }
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('retries a rider event when its database update fails', async () => {
        mocks.updateOne.mockRejectedValue(new Error('database unavailable'));
        await consumeRiderOrderEvents();
        const message = createMessage({
            type: 'rider_delivered',
            data: { orderId, riderId: 'rider-7' }
        });

        await consumerCallback?.(message);

        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'rider-order-events.retry',
            message.content,
            expect.objectContaining({
                persistent: true,
                headers: expect.objectContaining({ 'x-retry-count': 1 })
            })
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });
});
