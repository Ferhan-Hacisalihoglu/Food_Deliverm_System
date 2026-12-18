import { isValidObjectId } from 'mongoose';
import { getChannel } from '../config/rabbitmq';
import { getOrderQueue } from '../config/queues';
import Order from '../models/order.model';
import {
    assertQueueWithRetry,
    retryOrDeadLetter,
    sendToDeadLetterQueue
} from './queueHelpers';

interface RiderOrderEvent {
    type?: string;
    data?: {
        orderId?: unknown;
        riderId?: unknown;
    };
}

export async function consumeRiderOrderEvents() {
    const channel = getChannel();
    const queue = getOrderQueue();

    if (!channel) {
        throw new Error('RabbitMQ channel is not available');
    }

    await assertQueueWithRetry(channel, queue);
    await channel.prefetch(10);
    await channel.consume(queue, async message => {
        if (!message) {
            return;
        }

        let event: RiderOrderEvent;
        try {
            event = JSON.parse(message.content.toString()) as RiderOrderEvent;
        } catch (error) {
            console.error('Sending invalid rider order message to DLQ:', error);
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        const orderId = event.data?.orderId;
        const riderId = event.data?.riderId;
        if (
            typeof orderId !== 'string' ||
            !isValidObjectId(orderId) ||
            typeof riderId !== 'string' ||
            !riderId
        ) {
            console.error('Sending invalid rider order event to DLQ');
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        try {
            let result: { matchedCount: number };
            switch (event.type) {
                case 'rider_assign':
                    result = await Order.updateOne(
                        {
                            _id: orderId,
                            status: 'ready_for_rider',
                            paymentStatus: 'paid',
                            riderId: null
                        },
                        { $set: { riderId, status: 'rider_assigned' } },
                        { runValidators: true }
                    );
                    break;
                case 'rider_picked_up':
                    result = await Order.updateOne(
                        {
                            _id: orderId,
                            riderId,
                            paymentStatus: 'paid',
                            status: 'rider_assigned'
                        },
                        { $set: { status: 'picked_up' } },
                        { runValidators: true }
                    );
                    break;
                case 'rider_delivered':
                    result = await Order.updateOne(
                        {
                            _id: orderId,
                            riderId,
                            paymentStatus: 'paid',
                            status: { $in: ['rider_assigned', 'picked_up'] }
                        },
                        { $set: { status: 'delivered' } },
                        { runValidators: true }
                    );
                    break;
                case 'rider_cancelled':
                    result = await Order.updateOne(
                        {
                            _id: orderId,
                            riderId,
                            paymentStatus: 'paid',
                            status: 'rider_assigned'
                        },
                        { $set: { riderId: null, status: 'ready_for_rider' } },
                        { runValidators: true }
                    );
                    break;
                default:
                    console.error(`Sending unsupported rider order event to DLQ: ${event.type}`);
                    await sendToDeadLetterQueue(channel, queue, message);
                    return;
            }

            if (result.matchedCount === 0) {
                console.warn(`Rider order event did not match an available order: ${orderId}`);
            }

            channel.ack(message);
        } catch (error) {
            console.error(`Failed to process rider event for order ${orderId}:`, error);
            await retryOrDeadLetter(channel, queue, message, error);
        }
    });

    console.log(`Consuming rider order events from ${queue}`);
}
