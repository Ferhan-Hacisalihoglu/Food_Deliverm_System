import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { getChannel, waitForChannelDrain } from '../src/config/rabbitmq';
import { getRedisClient } from '../src/config/redis';
import OrderOutbox from '../src/models/orderOutbox.model';
import { assignRiderToOrder } from '../src/controllers/rider/assignRiderToOrder.controller';
import { cancelOrder } from '../src/controllers/rider/cancelOrder.controller';
import { markOrderDelivered } from '../src/controllers/rider/deliverOrder.controller';
import { markOrderPickedUp } from '../src/controllers/rider/pickedUpOrder.controller';
import { enqueueRiderOrderEvent, ORDER_EVENTS_REDIS_STREAM } from '../src/utils/orderQueue';
import {
    enqueuePendingOrderOutboxEvents,
    forwardOneOrderEvent
} from '../src/utils/orderQueueWorker';

vi.mock('../src/config/rabbitmq', () => ({
    getChannel: vi.fn(),
    waitForChannelDrain: vi.fn()
}));

vi.mock('../src/config/redis', () => ({
    getRedisClient: vi.fn()
}));

vi.mock('../src/models/orderOutbox.model', () => ({
    default: {
        findOneAndUpdate: vi.fn(),
        updateOne: vi.fn()
    }
}));

const channel = {
    assertQueue: vi.fn(),
    sendToQueue: vi.fn(),
    waitForConfirms: vi.fn(),
    once: vi.fn()
};

const redis = {
    xAdd: vi.fn(),
    xGroupCreate: vi.fn(),
    xAutoClaim: vi.fn(),
    xReadGroup: vi.fn(),
    xAck: vi.fn(),
    eval: vi.fn(),
    del: vi.fn()
};

function createRequest(orderId: string, user?: { id: string }) {
    return {
        params: { orderId },
        user
    } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
    } as unknown as Response;
}

function streamMessage(id: string, event: unknown) {
    return [{
        name: ORDER_EVENTS_REDIS_STREAM,
        messages: [{
            id,
            message: { event: JSON.stringify(event) }
        }]
    }];
}

beforeEach(() => {
    vi.resetAllMocks();
    process.env.ORDER_QUEUE = 'rider-order-events';
    process.env.PAYMENT_QUEUE = 'payment-events';
    process.env.ORDER_EVENTS_QUEUE = 'order-lifecycle-events';
    channel.assertQueue.mockResolvedValue(undefined);
    channel.sendToQueue.mockReturnValue(true);
    channel.waitForConfirms.mockResolvedValue(undefined);
    redis.xAdd.mockResolvedValue('1-0');
    redis.xGroupCreate.mockResolvedValue(undefined);
    redis.xAutoClaim.mockResolvedValue({ nextId: '0-0', messages: [] });
    redis.xReadGroup.mockResolvedValue(null);
    redis.xAck.mockResolvedValue(1);
    redis.eval.mockResolvedValue(1);
    redis.del.mockResolvedValue(1);
    vi.mocked(OrderOutbox.findOneAndUpdate).mockResolvedValue(null as never);
    vi.mocked(OrderOutbox.updateOne).mockResolvedValue({ matchedCount: 1 } as never);
    vi.mocked(getChannel).mockReturnValue(channel as never);
    vi.mocked(getRedisClient).mockReturnValue(redis as never);
});

describe('rider order controllers', () => {
    it.each([
        [assignRiderToOrder, 'rider_assign'],
        [markOrderPickedUp, 'rider_picked_up'],
        [markOrderDelivered, 'rider_delivered'],
        [cancelOrder, 'rider_cancelled']
    ] as const)('queues %s events for the authenticated rider', async (controller, event) => {
        const orderId = '64b64c23fd4d8c84a8f410a1';
        const res = createResponse();

        await controller(createRequest(orderId, { id: 'rider-7' }), res);

        expect(redis.xAdd).toHaveBeenCalledWith(
            ORDER_EVENTS_REDIS_STREAM,
            '*',
            { event: expect.any(String) },
            expect.any(Object)
        );
        const [, , fields] = redis.xAdd.mock.calls[0];
        expect(JSON.parse(fields.event)).toEqual(expect.objectContaining({
            type: event,
            destination: 'orders',
            data: { orderId, riderId: 'rider-7' }
        }));
        expect(channel.sendToQueue).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(202);
    });

    it('rejects invalid order ids without publishing an event', async () => {
        const res = createResponse();

        await assignRiderToOrder(createRequest('not-an-object-id', { id: 'rider-7' }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(redis.xAdd).not.toHaveBeenCalled();
    });

    it('requires an authenticated rider', async () => {
        const res = createResponse();

        await cancelOrder(createRequest('64b64c23fd4d8c84a8f410a1'), res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(redis.xAdd).not.toHaveBeenCalled();
    });

    it('reports the order service as unavailable when queueing fails', async () => {
        redis.xAdd.mockRejectedValue(new Error('Redis unavailable'));
        const res = createResponse();

        await markOrderDelivered(
            createRequest('64b64c23fd4d8c84a8f410a1', { id: 'rider-7' }),
            res
        );

        expect(res.status).toHaveBeenCalledWith(503);
    });
});

describe('enqueueRiderOrderEvent', () => {
    it('adds the event to the Redis stream even without explicit queue env', async () => {
        delete process.env.ORDER_QUEUE;

        await enqueueRiderOrderEvent('rider_assign', 'order-1', 'rider-7');

        expect(redis.xAdd).toHaveBeenCalledWith(
            ORDER_EVENTS_REDIS_STREAM,
            '*',
            { event: expect.any(String) },
            expect.any(Object)
        );
    });
});

describe('forwardOneOrderEvent', () => {
    it('publishes the stream event to RabbitMQ and acknowledges it after confirmation', async () => {
        const event = {
            eventId: 'event-1',
            type: 'rider_assign',
            destination: 'orders',
            data: { orderId: 'order-1', riderId: 'rider-7' }
        };
        redis.xReadGroup.mockResolvedValue(streamMessage('1-0', event));

        await forwardOneOrderEvent();

        expect(redis.xGroupCreate).toHaveBeenCalledWith(
            ORDER_EVENTS_REDIS_STREAM,
            'order-event-workers',
            '0',
            { MKSTREAM: true }
        );
        expect(channel.assertQueue).toHaveBeenCalledWith('rider-order-events', {
            durable: true
        });
        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'rider-order-events',
            expect.any(Buffer),
            { persistent: true }
        );
        expect(channel.waitForConfirms).toHaveBeenCalled();
        expect(OrderOutbox.updateOne).toHaveBeenCalledWith(
            { eventId: 'event-1', publishedAt: { $exists: false } },
            {
                $set: { publishedAt: expect.any(Date) },
                $unset: { leaseUntil: 1 }
            }
        );
        expect(redis.del).toHaveBeenCalledWith(
            `${ORDER_EVENTS_REDIS_STREAM}:outbox:event-1`
        );
        expect(redis.xAck).toHaveBeenCalledWith(
            ORDER_EVENTS_REDIS_STREAM,
            'order-event-workers',
            '1-0'
        );
    });

    it('waits for drain when RabbitMQ reports backpressure', async () => {
        const event = {
            eventId: 'event-1',
            type: 'rider_assign',
            destination: 'orders',
            data: { orderId: 'order-1', riderId: 'rider-7' }
        };
        redis.xReadGroup.mockResolvedValue(streamMessage('1-0', event));
        channel.sendToQueue.mockReturnValue(false);
        vi.mocked(waitForChannelDrain).mockResolvedValue(undefined);

        await forwardOneOrderEvent();

        expect(waitForChannelDrain).toHaveBeenCalledWith(channel);
        expect(channel.waitForConfirms).toHaveBeenCalled();
        expect(redis.xAck).toHaveBeenCalledWith(
            ORDER_EVENTS_REDIS_STREAM,
            'order-event-workers',
            '1-0'
        );
    });

    it('keeps the stream message pending when RabbitMQ does not confirm it', async () => {
        const event = {
            eventId: 'event-1',
            type: 'rider_assign',
            destination: 'orders',
            data: { orderId: 'order-1', riderId: 'rider-7' }
        };
        redis.xReadGroup.mockResolvedValue(streamMessage('1-0', event));
        channel.waitForConfirms.mockRejectedValue(new Error('RabbitMQ unavailable'));

        await expect(forwardOneOrderEvent()).rejects.toThrow('RabbitMQ unavailable');

        expect(redis.xAck).not.toHaveBeenCalled();
    });

    it('routes lifecycle and payment events to their RabbitMQ queues', async () => {
        process.env.ORDER_EVENTS_QUEUE = 'order-lifecycle-events';
        redis.xReadGroup
            .mockResolvedValueOnce(streamMessage('2-0', {
                eventId: 'event-2',
                type: 'order_created',
                destination: 'lifecycle',
                data: { orderId: 'order-1' }
            }))
            .mockResolvedValueOnce(streamMessage('3-0', {
                eventId: 'event-3',
                type: 'payment_success',
                destination: 'payment',
                data: { orderId: 'order-1' }
            }));

        await forwardOneOrderEvent();
        await forwardOneOrderEvent();

        expect(channel.sendToQueue).toHaveBeenNthCalledWith(
            1,
            'order-lifecycle-events',
            expect.any(Buffer),
            { persistent: true }
        );
        expect(channel.sendToQueue).toHaveBeenNthCalledWith(
            2,
            'payment-events',
            expect.any(Buffer),
            { persistent: true }
        );
    });

    it('stages Mongo outbox events in the Redis stream before forwarding them', async () => {
        const outboxEvent = {
            eventId: 'event-outbox',
            type: 'order_created',
            destination: 'lifecycle',
            data: { orderId: 'order-2' }
        };
        vi.mocked(OrderOutbox.findOneAndUpdate)
            .mockResolvedValueOnce(outboxEvent as never)
            .mockResolvedValueOnce(null as never);

        await enqueuePendingOrderOutboxEvents();

        expect(OrderOutbox.findOneAndUpdate).toHaveBeenCalledWith(
            expect.objectContaining({
                publishedAt: { $exists: false },
                $or: expect.any(Array)
            }),
            expect.objectContaining({
                $set: { leaseUntil: expect.any(Date) },
                $inc: { attempts: 1 }
            }),
            { new: true, sort: { createdAt: 1 } }
        );
        expect(redis.eval).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                keys: [
                    `${ORDER_EVENTS_REDIS_STREAM}:outbox:event-outbox`,
                    ORDER_EVENTS_REDIS_STREAM
                ],
                arguments: [
                    '3600',
                    JSON.stringify(outboxEvent)
                ]
            })
        );
    });

    it('releases the outbox lease when Redis staging fails', async () => {
        vi.mocked(OrderOutbox.findOneAndUpdate).mockResolvedValueOnce({
            eventId: 'event-outbox',
            type: 'order_created',
            destination: 'lifecycle',
            data: { orderId: 'order-2' }
        } as never);
        redis.eval.mockRejectedValue(new Error('Redis unavailable'));

        await expect(enqueuePendingOrderOutboxEvents()).rejects.toThrow('Redis unavailable');

        expect(OrderOutbox.updateOne).toHaveBeenCalledWith(
            { eventId: 'event-outbox', publishedAt: { $exists: false } },
            { $set: { leaseUntil: expect.any(Date) } }
        );
    });
});
