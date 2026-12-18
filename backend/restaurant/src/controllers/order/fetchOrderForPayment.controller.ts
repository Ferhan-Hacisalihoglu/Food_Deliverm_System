import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Order from '../../models/order.model';

export async function fetchOrderForPayment(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { orderId } = req.params;
        if (!isValidObjectId(orderId)) {
            return res.status(400).json({ message: 'Invalid order id' });
        }

        const order = await Order.findOne({ _id: orderId, userId: req.user.id });
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        return res.status(200).json({
            order: {
                id: order.id,
                userId: order.userId.toString(),
                totalAmount: order.totalAmount,
                paymentStatus: order.paymentStatus,
                status: order.status
            }
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}