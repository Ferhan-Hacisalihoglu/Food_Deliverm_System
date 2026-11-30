import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { publishRiderOrderEvent } from '../../utils/orderQueue';

export async function cancelOrder(req: Request, res: Response) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const orderId = req.params.orderId;
    if (typeof orderId !== 'string' || !isValidObjectId(orderId)) {
        return res.status(400).json({ message: 'Invalid order id' });
    }

    try {
        await publishRiderOrderEvent('rider_cancelled', orderId, req.user.id);
        return res.status(202).json({
            message: 'Order assignment cancellation requested'
        });
    } catch (error) {
        console.error('Failed to publish assignment cancellation:', error);
        return res.status(503).json({ message: 'Order service is unavailable' });
    }
}