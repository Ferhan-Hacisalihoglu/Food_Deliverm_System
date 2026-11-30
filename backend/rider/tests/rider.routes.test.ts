import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { getChannel } from '../src/config/rabbitmq';
import { assignRiderToOrder } from '../src/controller/rider/assignRiderToOrder.controller';
import { cancelOrder } from '../src/controller/rider/cancaledOrder.controller';
import { markOrderDelivered } from '../src/controller/rider/orderDelivired.controller';
import { publishRiderOrderEvent } from '../src/utils/orderQueue';

vi.mock('../src/config/rabbitmq', () => ({
    getChannel: vi.fn()
}));

const channel = {
    assertQueue: vi.fn(),
    sendToQueue: vi.fn()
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
    vi.mocked(getChannel).mockReturnValue(channel as never);
});

describe('rider order controllers', () => {
    it.each([
        [assignRiderToOrder, 'rider_assign'],
        [markOrderDelivered, 'rider_delivered'],
        [cancelOrder, 'rider_cancelled']
    ] as const)('publishes %s events for the authenticated rider', async (controller, event) => {
        const orderId = '64b64c23fd4d8c84a8f410a1';
        const res = createResponse();

        await controller(createRequest(orderId, { id: 'rider-7' }), res);

        expect(channel.assertQueue).toHaveBeenCalledWith('rider-order-events', {
            durable: true
        });
        const [queue, message, options] = channel.sendToQueue.mock.calls[0];
        expect(queue).toBe('rider-order-events');
        expect(JSON.parse(message.toString())).toEqual({
            type: event,
            data: { orderId, riderId: 'rider-7' }
        });
        expect(options).toEqual({ persistent: true });
        expect(res.status).toHaveBeenCalledWith(202);
    });

    it('rejects invalid order ids without publishing an event', async () => {
        const res = createResponse();

        await assignRiderToOrder(createRequest('not-an-object-id', { id: 'rider-7' }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(channel.sendToQueue).not.toHaveBeenCalled();
    });

    it('requires an authenticated rider', async () => {
        const res = createResponse();

        await cancelOrder(createRequest('64b64c23fd4d8c84a8f410a1'), res);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(channel.sendToQueue).not.toHaveBeenCalled();
    });

    it('reports the order service as unavailable when publishing fails', async () => {
        channel.assertQueue.mockRejectedValue(new Error('RabbitMQ unavailable'));
        const res = createResponse();

        await markOrderDelivered(
            createRequest('64b64c23fd4d8c84a8f410a1', { id: 'rider-7' }),
            res
        );

        expect(res.status).toHaveBeenCalledWith(503);
    });
});

describe('publishRiderOrderEvent', () => {
    it('fails explicitly when the queue is not configured', async () => {
        delete process.env.ORDER_QUEUE;

        await expect(
            publishRiderOrderEvent('rider_assign', 'order-1', 'rider-7')
        ).rejects.toThrow('Order queue is not configured');
        expect(channel.sendToQueue).not.toHaveBeenCalled();
    });
});
