import { Router } from 'express';
import {
    createOrder,
    fetchOrderForPayment,
    fetchRestaurantOrders,
    fetchSingleOrder,
    getMyOrder,
    updateOrderStatus
} from '../controllers/order';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.post('/', requireAuth, requireRole('user'), createOrder);
router.get('/mine', requireAuth, requireRole('user'), getMyOrder);
router.get(
    '/restaurant/:restaurantId',
    requireAuth,
    requireRole('seller'),
    fetchRestaurantOrders
);
router.get('/:orderId/payment', requireAuth, requireRole('user'), fetchOrderForPayment);
router.get('/:orderId', requireAuth, fetchSingleOrder);
router.patch(
    '/:orderId/status',
    requireAuth,
    requireRole('seller'),
    updateOrderStatus
);

export default router;