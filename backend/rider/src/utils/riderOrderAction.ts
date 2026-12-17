import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { enqueueRiderOrderEvent, RiderOrderEventType } from './orderQueue';

interface RiderOrderActionMessages {
    success: string;
    failure: string;
}

export async function handleRiderOrderAction(
    req: Request<{ orderId: string }>,
    res: Response,
    eventType: RiderOrderEventType,
    messages: RiderOrderActionMessages
) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const orderId = req.params.orderId;
    if (!isValidObjectId(orderId)) {
        return res.status(400).json({ message: 'Invalid order id' });
    }

    try {
        await enqueueRiderOrderEvent(eventType, orderId, req.user.id);
        return res.status(202).json({ message: messages.success });
    } catch (error) {
        console.error(messages.failure, error);
        return res.status(503).json({ message: 'Order service is unavailable' });
    }
}
