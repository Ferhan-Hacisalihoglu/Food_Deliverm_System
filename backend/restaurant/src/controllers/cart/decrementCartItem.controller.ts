import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Cart from '../../models/cart.model';

export async function decrementCartItem(req: Request, res: Response) {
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

        if (cartItem.quantity <= 1) {
            await cartItem.deleteOne();
            return res.status(200).json({ message: 'Item removed from cart', cartItem: null });
        }

        cartItem.quantity -= 1;
        await cartItem.save();

        return res.status(200).json({ cartItem });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
