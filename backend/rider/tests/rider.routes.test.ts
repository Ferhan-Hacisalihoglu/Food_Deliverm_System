import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { getChannel } from '../src/config/rabbitmq';
import { getRedisClient } from '../src/config/redis';
import { assignRiderToOrder } from '../src/controllers/rider/assignRiderToOrder.controller';
import { cancelOrder } from '../src/controllers/rider/cancelOrder.controller';
import { markOrderDelivered } from '../src/controllers/rider/deliverOrder.controller';
import { markOrderPickedUp } from '../src/controllers/rider/pickedUpOrder.controller';
import { enqueueRiderOrderEvent, RIDER_ORDER_REDIS_QUEUE } from '../src/utils/orderQueue';
import { forwardOneRiderOrderEvent } from '../src/utils/orderQueueWorker';

vi.mock('../src/config/rabbitmq', () => ({
    getChannel: vi.fn()
}));

vi.mock('../src/config/redis', () => ({
    getRedisClient: vi.fn()
}));

const channel = {
    assertQueue: vi.fn(),
    sendToQueue: vi.fn(),
    waitForConfirms: vi.fn()
};

const redis = {
    lPush: vi.fn(),
    lIndex: vi.fn(),
    sendCommand: vi.fn(),
    lRem: vi.fn()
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

beforeEach(() => {
    vi.resetAllMocks();
    process.env.ORDER_QUEUE = 'rider-order-events';
    channel.assertQueue.mockResolvedValue(undefined);
    channel.sendToQueue.mockReturnValue(true);
    channel.waitForConfirms.mockResolvedValue(undefined);
    redis.lPush.mockResolvedValue(1);
    redis.lIndex.mockResolvedValue(null);
    redis.sendCommand.mockResolvedValue(null);
    redis.lRem.mockResolvedValue(1);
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

        expect(redis.lPush).toHaveBeenCalledWith(
            RIDER_ORDER_REDIS_QUEUE,
            expect.any(String)
        );
        const [queue, message] = redis.lPush.mock.calls[0];
        expect(queue).toBe(RIDER_ORDER_REDIS_QUEUE);
        expect(JSON.parse(message)).toEqual(expect.objectContaining({
            type: event,
            data: { orderId, riderId: 'rider-7' }
        }));
        expect(channel.sendToQueue).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(202);
    });

    it('rejects invalid order ids without publishing an event', async () => {
        const res = createResponse();

        await assignRiderToOrder(createRequest('not-an-object-id', { id: 'rider-7' }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(redis.lPush).not.toHaveBeenCalled();
    });

    it('requires an authenticated rider', async () => {
        const res = createResponse();

        await cancelOrder(createRequest('64b64c23fd4d8c84a8f410a1'), res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(redis.lPush).not.toHaveBeenCalled();
    });

    it('reports the order service as unavailable when queueing fails', async () => {
        redis.lPush.mockRejectedValue(new Error('Redis unavailable'));
        const res = createResponse();

        await markOrderDelivered(
            createRequest('64b64c23fd4d8c84a8f410a1', { id: 'rider-7' }),
            res
        );

        expect(res.status).toHaveBeenCalledWith(503);
    });
});

describe('enqueueRiderOrderEvent', () => {
    it('fails explicitly when the queue is not configured', async () => {
        delete process.env.ORDER_QUEUE;

        await expect(
            enqueueRiderOrderEvent('rider_assign', 'order-1', 'rider-7')
        ).rejects.toThrow('Order queue is not configured');
        expect(redis.lPush).not.toHaveBeenCalled();
    });
});

describe('forwardOneRiderOrderEvent', () => {
    it('publishes the queued event to RabbitMQ and removes it after confirmation', async () => {
        const message = JSON.stringify({
            eventId: 'event-1',
            type: 'rider_assign',
            data: { orderId: 'order-1', riderId: 'rider-7' }
        });
        redis.sendCommand.mockResolvedValue(message);

        await forwardOneRiderOrderEvent();

        expect(channel.assertQueue).toHaveBeenCalledWith('rider-order-events', {
            durable: true
        });
        expect(channel.sendToQueue).toHaveBeenCalledWith(
            'rider-order-events',
            expect.any(Buffer),
            { persistent: true }
        );
        expect(channel.waitForConfirms).toHaveBeenCalled();
        expect(redis.lRem).toHaveBeenCalledWith(
            `${RIDER_ORDER_REDIS_QUEUE}:processing`,
            1,
            message
        );
    });

    it('keeps the processing item when RabbitMQ does not confirm it', async () => {
        const message = JSON.stringify({
            eventId: 'event-1',
            type: 'rider_assign',
            data: { orderId: 'order-1', riderId: 'rider-7' }
        });
        redis.lIndex.mockResolvedValue(message);
        channel.waitForConfirms.mockRejectedValue(new Error('RabbitMQ unavailable'));

        await expect(forwardOneRiderOrderEvent()).rejects.toThrow('RabbitMQ unavailable');

        expect(redis.sendCommand).not.toHaveBeenCalled();
        expect(redis.lRem).not.toHaveBeenCalled();
    });
});
