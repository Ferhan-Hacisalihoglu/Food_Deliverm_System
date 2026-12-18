import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import { bumpRestaurantCacheVersion } from '../../lib/restaurantCache';
import { isValidRestaurantId } from './restaurant.validation';

export async function deleteRestaurantHandler(req: Request, res: Response) {
    try {
        const { restaurantId } = req.params;

        if (!isValidRestaurantId(restaurantId)) {
            return res.status(400).json({ message: 'Invalid restaurant id' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const restaurant = await Restaurant.findOneAndDelete({
            _id: restaurantId,
            ownerId: req.user.id
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        await bumpRestaurantCacheVersion();

        return res.status(200).json({ message: 'Restaurant deleted successfully' });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}