import { Router } from 'express';
import {
    addToCart,
    clearCart,
    decrementCartItem,
    deleteCartItem,
    fetchMyCart,
    incrementCartItem
} from '../controllers/cart';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.use(requireAuth, requireRole('user'));
router.get('/', fetchMyCart);
router.post('/', addToCart);
router.patch('/:itemId/increment', incrementCartItem);
router.patch('/:itemId/decrement', decrementCartItem);
router.delete('/', clearCart);
router.delete('/:itemId', deleteCartItem);

export default router;
