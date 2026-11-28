import { Request, Response } from 'express';
import Cart from '../../models/cart.model';

export async function clearCart(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const result = await Cart.deleteMany({ userId: req.user.id });
        return res.status(200).json({
            message: 'Cart cleared',
            deletedCount: result.deletedCount
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}