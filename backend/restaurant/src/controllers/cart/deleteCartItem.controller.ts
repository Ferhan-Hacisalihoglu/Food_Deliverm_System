import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Cart from '../../models/cart.model';

export async function deleteCartItem(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { itemId } = req.params;
        if (!isValidObjectId(itemId)) {
            return res.status(400).json({ message: 'Invalid menu item id' });
        }

        const result = await Cart.deleteOne({ userId: req.user.id, itemId });
        if (!result.deletedCount) {
            return res.status(404).json({ message: 'Cart item not found' });
        }

        return res.status(200).json({ message: 'Item removed from cart' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
