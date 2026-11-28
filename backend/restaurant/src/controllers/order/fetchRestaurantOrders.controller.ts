import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Order from '../../models/order.model';
import { Restaurant } from '../../models/restaurant.model';

export async function fetchRestaurantOrders(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { restaurantId } = req.params;
        if (!isValidObjectId(restaurantId)) {
            return res.status(400).json({ message: 'Invalid restaurant id' });
        }

        const restaurant = await Restaurant.findOne({
            _id: restaurantId,
            ownerId: req.user.id
        });
        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        const orders = await Order.find({ restaurantId })
            .sort({ createdAt: -1 });

        return res.status(200).json({ orders });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}