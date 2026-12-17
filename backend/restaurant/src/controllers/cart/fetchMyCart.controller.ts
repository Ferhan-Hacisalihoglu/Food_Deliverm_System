import { Request, Response } from 'express';
import Cart from '../../models/cart.model';

export async function fetchMyCart(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const cartItems = await Cart.find({ userId: req.user.id })
            .populate('itemId')
            .populate('restaurantId')
            .sort({ createdAt: 1 });

        return res.status(200).json({ cartItems });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}