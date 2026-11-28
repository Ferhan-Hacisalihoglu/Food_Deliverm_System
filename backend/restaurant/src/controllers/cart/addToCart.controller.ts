import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Cart from '../../models/cart.model';
import MenuItem from '../../models/menuItem.model';
import { Restaurant } from '../../models/restaurant.model';

export async function addToCart(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { itemId, restaurantId, quantity = 1 } = req.body ?? {};

        if (!isValidObjectId(itemId) || !isValidObjectId(restaurantId)) {
            return res.status(400).json({ message: 'Valid item and restaurant ids are required' });
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({ message: 'Quantity must be a positive integer' });
        }

        const [item, restaurant] = await Promise.all([
            MenuItem.findById(itemId),
            Restaurant.findOne({
                _id: restaurantId,
                isVerified: true,
                isBanned: { $ne: true },
                isOpen: true
            })
        ]);

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found or unavailable' });
        }

        if (!item || item.restaurantId.toString() !== restaurantId) {
            return res.status(404).json({ message: 'Menu item not found' });
        }

        if (!item.isAvailable) {
            return res.status(409).json({ message: 'Menu item is unavailable' });
        }

        const hasItemsFromAnotherRestaurant = await Cart.exists({
            userId: req.user.id,
            restaurantId: { $ne: restaurantId }
        });
        if (hasItemsFromAnotherRestaurant) {
            return res.status(409).json({
                message: 'Your cart already contains items from another restaurant'
            });
        }

        const cartItem = await Cart.findOneAndUpdate(
            { userId: req.user.id, restaurantId, itemId },
            { $inc: { quantity } },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );

        return res.status(200).json({ message: 'Item added to cart', cartItem });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}