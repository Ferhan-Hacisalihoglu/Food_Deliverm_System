import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { publishRiderOrderEvent } from '../../utils/orderQueue';

export async function markOrderDelivered(
    req: Request<{ orderId: string }>,
    res: Response
) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const orderId = req.params.orderId;
    if (!isValidObjectId(orderId)) {
        return res.status(400).json({ message: 'Invalid order id' });
    }

    try {
        await publishRiderOrderEvent('rider_delivered', orderId, req.user.id);
        return res.status(202).json({ message: 'Order delivery update requested' });
    } catch (error) {
        console.error('Failed to publish order delivery:', error);
        return res.status(503).json({ message: 'Order service is unavailable' });
    }
}