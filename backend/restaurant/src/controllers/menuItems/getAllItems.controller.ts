import { Request, Response } from 'express';
import MenuItem from '../../models/menuItem.model';
import { Restaurant } from '../../models/restaurant.model';
import { isValidRestaurantId } from '../restaurant/restaurant.validation';

export async function getAllItems(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { id } = req.params;

        if (!isValidRestaurantId(id)) {
            return res.status(400).json({ message: 'Invalid restaurant id' });
        }

        const restaurant = await Restaurant.findOne({
            _id: id,
            isBanned: { $ne: true }
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        const isOwner = req.user.id === restaurant.ownerId;
        const isUser = req.user.permissions?.includes('user') ||
            req.user.roleName?.toLowerCase() === 'user';

        if (!isOwner && !isUser) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        const menuItems = await MenuItem.find({ restaurantId: id }).sort({ name: 1 });

        return res.status(200).json({ menuItems });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
