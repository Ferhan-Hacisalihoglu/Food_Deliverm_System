import { Request, Response } from 'express';
import MenuItem from '../../models/menuItem.model';
import { Restaurant } from '../../models/restaurant.model';
import { isValidRestaurantId } from '../restaurant/restaurant.validation';

export async function toogleMenuItemAvailability(req: Request, res: Response) {
    try {
        const { itemId } = req.params;

        if (!isValidRestaurantId(itemId)) {
            return res.status(400).json({ message: 'Invalid menu item id' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const menuItem = await MenuItem.findById(itemId);

        if (!menuItem) {
            return res.status(404).json({ message: 'Menu item not found' });
        }

        const restaurant = await Restaurant.findOne({
            _id: menuItem.restaurantId,
            ownerId: req.user.id,
            isBanned: { $ne: true }
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Menu item not found' });
        }

        menuItem.isAvailable = !menuItem.isAvailable;
        await menuItem.save();

        return res.status(200).json({
            message: 'Menu item availability updated successfully',
            menuItem
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}