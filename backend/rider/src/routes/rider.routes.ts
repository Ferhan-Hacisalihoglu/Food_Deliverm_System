import { Router } from 'express';
import { assignRiderToOrder } from '../controllers/rider/assignRiderToOrder.controller';
import { cancelOrder } from '../controllers/rider/cancelOrder.controller';
import { markOrderDelivered } from '../controllers/rider/deliverOrder.controller';
import { getOrderHistory } from '../controllers/rider/getOrderHistory.controller';
import { getOrders } from '../controllers/rider/getOrders.controller';
import { markOrderPickedUp } from '../controllers/rider/pickedUpOrder.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.get('/orders', requireAuth, requireRole('rider'), getOrders);
router.get('/orders/history', requireAuth, requireRole('rider'), getOrderHistory);
router.patch('/orders/:orderId/assign', requireAuth, requireRole('rider'), assignRiderToOrder);
router.patch('/orders/:orderId/picked-up', requireAuth, requireRole('rider'), markOrderPickedUp);
router.patch('/orders/:orderId/delivered', requireAuth, requireRole('rider'), markOrderDelivered);
router.patch('/orders/:orderId/cancel', requireAuth, requireRole('rider'), cancelOrder);

export default router;
