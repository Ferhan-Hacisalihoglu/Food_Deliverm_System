import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import { bumpRestaurantCacheVersion } from '../../lib/restaurantCache';
import { isValidRestaurantId } from './restaurant.validation';

export async function updateUserBanStatusHandler(req: Request, res: Response) {
    try {
        const { userId } = req.params;
        const { isBanned } = req.body;

        if (!isValidRestaurantId(userId)) {
            return res.status(400).json({ message: 'Invalid user id' });
        }

        if (typeof isBanned !== 'boolean') {
            return res.status(400).json({ message: 'isBanned must be a boolean' });
        }

        const result = await Restaurant.updateMany(
            { ownerId: userId },
            { $set: { isBanned } }
        );

        await bumpRestaurantCacheVersion();

        return res.status(200).json({
            message: 'Restaurant ban status updated',
            updatedCount: result.modifiedCount
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
