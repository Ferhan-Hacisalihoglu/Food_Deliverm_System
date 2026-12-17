import { Request, Response } from 'express';
import { handleRiderOrderAction } from '../../utils/riderOrderAction';

export async function assignRiderToOrder(
    req: Request<{ orderId: string }>,
    res: Response
) {
    return handleRiderOrderAction(req, res, 'rider_assign', {
        success: 'Order assignment requested',
        failure: 'Failed to queue rider assignment:'
    });
}
