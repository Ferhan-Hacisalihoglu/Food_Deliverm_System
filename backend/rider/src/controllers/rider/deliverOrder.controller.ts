import { Request, Response } from 'express';
import { handleRiderOrderAction } from '../../utils/riderOrderAction';

export async function markOrderDelivered(
    req: Request<{ orderId: string }>,
    res: Response
) {
    return handleRiderOrderAction(req, res, 'rider_delivered', {
        success: 'Order delivery update requested',
        failure: 'Failed to queue order delivery:'
    });
}
