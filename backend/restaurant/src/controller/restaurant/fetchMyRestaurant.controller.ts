import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';

export async function fetchMyRestaurantHandler(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const restaurants = await Restaurant.find({
            ownerId: req.user.id,
            isBanned: { $ne: true }
        })
            .sort({ createdAt: -1 });

        return res.status(200).json({ restaurants });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}