import { isValidObjectId } from 'mongoose';
import { getChannel } from '../config/rabbitmq';
import Order from '../models/order.model';

interface PaymentEvent {
    type?: string;
    data?: {
        orderId?: unknown;
    };
}

export async function consumePaymentEvents() {
    const channel = getChannel();
    const queue = process.env.PAYMENT_QUEUE;

    if (!channel || !queue) {
        throw new Error('Payment queue is not configured');
    }

    await channel.assertQueue(queue, { durable: true });
    await channel.prefetch(10);
    await channel.consume(queue, async message => {
        if (!message) {
            return;
        }

        let event: PaymentEvent;
        try {
            event = JSON.parse(message.content.toString()) as PaymentEvent;
        } catch (error) {
            console.error('Discarding invalid payment message:', error);
            channel.ack(message);
            return;
        }

        const orderId = event.data?.orderId;
        if (
            event.type !== 'payment_success' ||
            typeof orderId !== 'string' ||
            !isValidObjectId(orderId)
        ) {
            console.error('Discarding unsupported or invalid payment event');
            channel.ack(message);
            return;
        }

        try {
            const result = await Order.updateOne(
                { _id: orderId },
                { $set: { paymentStatus: 'paid' } }
            );

            if (result.matchedCount === 0) {
                console.error(`Payment event references missing order ${orderId}`);
            }

            channel.ack(message);
        } catch (error) {
            console.error(`Failed to process payment event for order ${orderId}:`, error);
            channel.nack(message, false, true);
        }
    });

    console.log(`Consuming payment events from ${queue}`);
}
