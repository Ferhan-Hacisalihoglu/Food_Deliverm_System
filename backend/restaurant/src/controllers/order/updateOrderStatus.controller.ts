import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Order, { orderStatuses, OrderStatus } from '../../models/order.model';
import { Restaurant } from '../../models/restaurant.model';
import { createOrderOutboxEvent } from '../../utils/orderOutbox';

const allowedTransitions: Partial<Record<OrderStatus, OrderStatus[]>> = {
    placed: ['accepted', 'cancelled'],
    accepted: ['preparing', 'cancelled'],
    preparing: ['ready_for_rider']
};

export async function updateOrderStatus(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { orderId } = req.params;
        const { status } = req.body ?? {};
        if (!isValidObjectId(orderId)) {
            return res.status(400).json({ message: 'Invalid order id' });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const restaurant = await Restaurant.findOne({
            _id: order.restaurantId,
            ownerId: req.user.id
        });
        if (!restaurant) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        const nextStatuses = allowedTransitions[order.status] ?? [];
        const nextStatus = orderStatuses.find(candidate => candidate === status);
        if (
            !nextStatus ||
            !nextStatuses.includes(nextStatus)
        ) {
            return res.status(400).json({
                message: 'Invalid order status transition',
                allowedStatuses: nextStatuses
            });
        }

        const previousStatus = order.status;
        const session = await Order.startSession();
        let updated = false;
        try {
            await session.withTransaction(async () => {
                updated = false;
                const result = await Order.updateOne(
                    { _id: order._id, status: previousStatus },
                    { $set: { status: nextStatus } },
                    { runValidators: true, session }
                );

                if (result.matchedCount === 0) {
                    return;
                }

                updated = true;
                await createOrderOutboxEvent(session, 'order_status_changed', {
                    orderId: String(order._id),
                    restaurantId: String(order.restaurantId),
                    previousStatus,
                    status: nextStatus,
                    actorId: req.user!.id
                });
            });
        } finally {
            await session.endSession();
        }

        if (!updated) {
            return res.status(409).json({
                message: 'Order status changed while this update was being processed'
            });
        }

        order.status = nextStatus;
        return res.status(200).json({ order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}