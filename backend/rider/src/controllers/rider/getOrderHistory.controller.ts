import { Request, Response } from 'express';
import Order from '../../models/order.model';
import { ORDER_LIST_FIELDS } from '../../utils/orderFields';

const HISTORY_LIMIT = 50;

export async function getOrderHistory(req: Request, res: Response) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
        const orders = await Order.find({
            riderId: req.user.id,
            status: 'delivered'
        })
            .select(ORDER_LIST_FIELDS)
            .sort({ createdAt: -1 })
            .limit(HISTORY_LIMIT);

        return res.status(200).json({ orders });
    } catch (error) {
        console.error('Failed to fetch rider order history:', error);
        return res.status(500).json({ message: 'Failed to fetch order history' });
    }
}
