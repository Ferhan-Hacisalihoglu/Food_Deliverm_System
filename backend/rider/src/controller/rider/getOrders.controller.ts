import { Request, Response } from 'express';
import Order from '../../models/order.model';

export async function getOrders(req: Request, res: Response) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
        const orders = await Order.find({
            paymentStatus: 'paid',
            $or: [
                { status: 'ready_for_rider', riderId: null },
                {
                    riderId: req.user.id,
                    status: { $in: ['rider_assigned', 'picked_up'] }
                }
            ]
        })
            .select('restaurantId restaurantName items riderAmount distance deliveryAddress status createdAt')
            .sort({ createdAt: -1 });

        return res.status(200).json({ orders });
    } catch (error) {
        console.error('Failed to fetch rider orders:', error);
        return res.status(500).json({ message: 'Failed to fetch orders' });
    }
}