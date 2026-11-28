import { Request, Response } from 'express';
import Order from '../../models/order.model';

export async function getMyOrder(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const orders = await Order.find({ userId: req.user.id })
            .sort({ createdAt: -1 });

        return res.status(200).json({ orders });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}