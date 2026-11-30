import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getChannel } from '../src/config/rabbitmq';
import Order from '../src/models/order.model';
import { consumeRiderOrderEvents } from '../src/consumers/order.consumer';
import { consumePaymentEvents } from '../src/consumers/payment.consumer';

const mocks = vi.hoisted(() => ({
    getChannel: vi.fn(),
    updateOne: vi.fn()
}));

vi.mock('../src/config/rabbitmq', () => ({
    getChannel: mocks.getChannel
}));

vi.mock('../src/models/order.model', () => ({
    default: { updateOne: mocks.updateOne }
}));

const channel = {
    assertQueue: vi.fn(),
    prefetch: vi.fn(),
    consume: vi.fn(),
    ack: vi.fn(),
    nack: vi.fn()
};

const orderId = '64b64c23fd4d8c84a8f410a1';
let consumerCallback: ((message: any) => Promise<void>) | undefined;

function createMessage(value: unknown) {
    return { content: Buffer.from(JSON.stringify(value)) };
}

beforeEach(() => {
    vi.resetAllMocks();
    process.env.ORDER_QUEUE = 'rider-order-events';
    process.env.PAYMENT_QUEUE = 'payment-events';
    channel.assertQueue.mockResolvedValue(undefined);
    channel.prefetch.mockResolvedValue(undefined);
    channel.consume.mockImplementation(async (_queue, callback) => {
        consumerCallback = callback;
        return { consumerTag: 'consumer' } as never;
    });
    mocks.getChannel.mockReturnValue(channel);
    mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
});

describe('restaurant RabbitMQ consumers', () => {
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
            { _id: orderId },
            { $set: { paymentStatus: 'paid' } }
        );
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('acknowledges invalid payment events without changing an order', async () => {
        await consumePaymentEvents();
        const message = createMessage({
            type: 'payment_success',
            data: { orderId: 'invalid' }
        });

        await consumerCallback?.(message);

        expect(Order.updateOne).not.toHaveBeenCalled();
        expect(channel.ack).toHaveBeenCalledWith(message);
    });

    it('requeues a payment event when the database update fails', async () => {
        mocks.updateOne.mockRejectedValue(new Error('database unavailable'));
        await consumePaymentEvents();
        const message = createMessage({
            type: 'payment_success',
            data: { orderId }
        });

        await consumerCallback?.(message);

        expect(channel.nack).toHaveBeenCalledWith(message, false, true);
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

    it('does not acknowledge an event when its database update fails', async () => {
        mocks.updateOne.mockRejectedValue(new Error('database unavailable'));
        await consumeRiderOrderEvents();
        const message = createMessage({
            type: 'rider_delivered',
            data: { orderId, riderId: 'rider-7' }
        });

        await consumerCallback?.(message);

        expect(channel.nack).toHaveBeenCalledWith(message, false, true);
    });
});
