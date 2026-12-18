import { isValidObjectId } from 'mongoose';
import { getChannel } from '../config/rabbitmq';
import { getPaymentQueue } from '../config/queues';
import Order from '../models/order.model';
import {
    assertQueueWithRetry,
    retryOrDeadLetter,
    sendToDeadLetterQueue
} from './queueHelpers';

interface PaymentEvent {
    type?: string;
    data?: {
        orderId?: unknown;
    };
}

export async function consumePaymentEvents() {
    const channel = getChannel();
    const queue = getPaymentQueue();

    if (!channel) {
        throw new Error('RabbitMQ channel is not available');
    }

    await assertQueueWithRetry(channel, queue);
    await channel.prefetch(10);
    await channel.consume(queue, async message => {
        if (!message) {
            return;
        }

        let event: PaymentEvent;
        try {
            event = JSON.parse(message.content.toString()) as PaymentEvent;
        } catch (error) {
            console.error('Sending invalid payment message to DLQ:', error);
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        const orderId = event.data?.orderId;
        if (
            event.type !== 'payment_success' ||
            typeof orderId !== 'string' ||
            !isValidObjectId(orderId)
        ) {
            console.error('Sending unsupported or invalid payment event to DLQ');
            await sendToDeadLetterQueue(channel, queue, message);
            return;
        }

        try {
            const result = await Order.updateOne(
                {
                    _id: orderId,
                    status: { $ne: 'cancelled' },
                    paymentStatus: { $ne: 'paid' }
                },
                { $set: { paymentStatus: 'paid' } }
            );

            if (result.matchedCount === 0) {
                console.warn(`Payment event did not update order ${orderId}`);
            }

            channel.ack(message);
        } catch (error) {
            console.error(`Failed to process payment event for order ${orderId}:`, error);
            await retryOrDeadLetter(channel, queue, message, error);
        }
    });

    console.log(`Consuming payment events from ${queue}`);
}
