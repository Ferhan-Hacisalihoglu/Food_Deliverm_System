import { getChannel } from '../config/rabbitmq';

export type RiderOrderEventType =
    | 'rider_assign'
    | 'rider_delivered'
    | 'rider_cancelled';

export async function publishRiderOrderEvent(
    type: RiderOrderEventType,
    orderId: string,
    riderId: string
) {
    const channel = getChannel();
    const queue = process.env.ORDER_QUEUE;

    if (!channel || !queue) {
        throw new Error('Order queue is not configured');
    }

    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify({
            type,
            data: { orderId, riderId }
        })),
        { persistent: true }
    );
}
