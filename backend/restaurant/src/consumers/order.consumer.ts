import { isValidObjectId } from 'mongoose';
import { getChannel } from '../config/rabbitmq';
import Order from '../models/order.model';

interface RiderOrderEvent {
    type?: string;
    data?: {
        orderId?: unknown;
        riderId?: unknown;
    };
}

export async function consumeRiderOrderEvents() {
    const channel = getChannel();
    const queue = process.env.ORDER_QUEUE;

    if (!channel || !queue) {
        throw new Error('Order queue is not configured');
    }

    await channel.assertQueue(queue, { durable: true });
    await channel.prefetch(10);
    await channel.consume(queue, async message => {
        if (!message) {
            return;
        }

        let event: RiderOrderEvent;
        try {
            event = JSON.parse(message.content.toString()) as RiderOrderEvent;
        } catch (error) {
            console.error('Discarding invalid rider order message:', error);
            channel.ack(message);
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
            console.error('Discarding invalid rider order event');
            channel.ack(message);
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
                            status: 'rider_assigned'
                        },
                        { $set: { riderId: null, status: 'ready_for_rider' } },
                        { runValidators: true }
                    );
                    break;
                default:
                    console.error(`Discarding unsupported rider order event: ${event.type}`);
                    channel.ack(message);
                    return;
            }

            if (result.matchedCount === 0) {
                console.warn(`Rider order event did not match an available order: ${orderId}`);
            }

            channel.ack(message);
        } catch (error) {
            console.error(`Failed to process rider event for order ${orderId}:`, error);
            channel.nack(message, false, true);
        }
    });

    console.log(`Consuming rider order events from ${queue}`);
}
