import { Request, Response } from 'express';
import { handleRiderOrderAction } from '../../utils/riderOrderAction';

export async function cancelOrder(
    req: Request<{ orderId: string }>,
    res: Response
) {
    return handleRiderOrderAction(req, res, 'rider_cancelled', {
        success: 'Order assignment cancellation requested',
        failure: 'Failed to queue assignment cancellation:'
    });
}
