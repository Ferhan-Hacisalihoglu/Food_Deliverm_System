import { Router } from 'express';
import {
    assignRiderToOrder
} from '../controller/rider/assignRiderToOrder.controller';
import { cancelOrder } from '../controller/rider/cancaledOrder.controller';
import { getOrders } from '../controller/rider/getOrders.controller';
import { markOrderDelivered } from '../controller/rider/orderDelivired.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.get('/orders', requireAuth, requireRole('rider'), getOrders);
router.patch('/orders/:orderId/assign',requireAuth,requireRole('rider'),assignRiderToOrder);
router.patch('/orders/:orderId/delivered',requireAuth,requireRole('rider'),markOrderDelivered);
router.patch('/orders/:orderId/cancel',requireAuth,requireRole('rider'),cancelOrder);

export default router;