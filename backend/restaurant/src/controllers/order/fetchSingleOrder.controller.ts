import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Order from '../../models/order.model';
import { Restaurant } from '../../models/restaurant.model';

export async function fetchSingleOrder(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { orderId } = req.params;
        if (!isValidObjectId(orderId)) {
            return res.status(400).json({ message: 'Invalid order id' });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.userId !== req.user.id) {
            const restaurant = await Restaurant.findOne({
                _id: order.restaurantId,
                ownerId: req.user.id
            });

            if (!restaurant) {
                return res.status(403).json({ message: 'Forbidden' });
            }
        }

        return res.status(200).json({ order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}