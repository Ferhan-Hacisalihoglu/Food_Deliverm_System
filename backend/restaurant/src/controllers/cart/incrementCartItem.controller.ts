import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Cart from '../../models/cart.model';
import MenuItem from '../../models/menuItem.model';

export async function incrementCartItem(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { itemId } = req.params;
        if (!isValidObjectId(itemId)) {
            return res.status(400).json({ message: 'Invalid menu item id' });
        }

        const cartItem = await Cart.findOne({ userId: req.user.id, itemId });
        if (!cartItem) {
            return res.status(404).json({ message: 'Cart item not found' });
        }

        const item = await MenuItem.findById(itemId);
        if (
            !item ||
            item.restaurantId.toString() !== cartItem.restaurantId.toString() ||
            !item.isAvailable
        ) {
            return res.status(409).json({ message: 'Menu item is unavailable' });
        }

        cartItem.quantity += 1;
        await cartItem.save();

        return res.status(200).json({ cartItem });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}