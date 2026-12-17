import { Request, Response } from 'express';
import { handleRiderOrderAction } from '../../utils/riderOrderAction';

export async function markOrderPickedUp(
    req: Request<{ orderId: string }>,
    res: Response
) {
    return handleRiderOrderAction(req, res, 'rider_picked_up', {
        success: 'Order pickup update requested',
        failure: 'Failed to queue order pickup:'
    });
}
