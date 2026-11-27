import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import { isValidRestaurantId } from './restaurant.validation';

export async function fetchSingleRestaurantHandler(req: Request, res: Response) {
    try {
        const { restaurantId } = req.params;

        if (!isValidRestaurantId(restaurantId)) {
            return res.status(400).json({ message: 'Invalid restaurant id' });
        }

        const restaurant = await Restaurant.findOne({
            _id: restaurantId,
            isVerified: true,
            isBanned: { $ne: true }
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        return res.status(200).json({ restaurant });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}