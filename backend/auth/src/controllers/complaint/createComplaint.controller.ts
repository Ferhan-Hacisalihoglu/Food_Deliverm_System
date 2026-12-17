import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Complaint } from '../../models/complaint.model';
import { ComplaintOrder } from '../../models/order.model';

const PAST_ORDER_STATUSES = ['delivered', 'cancelled'];
const COMPLAINT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export async function createComplaintHandler(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { orderId, title, description } = req.body ?? {};

        if (typeof orderId !== 'string' || !isValidObjectId(orderId)) {
            return res.status(400).json({ message: 'A valid order id is required' });
        }

        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({ message: 'title is required' });
        }

        if (typeof description !== 'string' || !description.trim()) {
            return res.status(400).json({ message: 'description is required' });
        }

        const order = await ComplaintOrder.findOne({
            _id: orderId,
            userId: req.user.id
        });

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (!PAST_ORDER_STATUSES.includes(order.status)) {
            return res.status(400).json({ message: 'Only past orders can be reported' });
        }

        const orderCreatedAt = order.createdAt?.getTime();
        if (
            typeof orderCreatedAt !== 'number' ||
            !Number.isFinite(orderCreatedAt) ||
            Date.now() - orderCreatedAt > COMPLAINT_WINDOW_MS
        ) {
            return res.status(400).json({ message: 'Complaints can only be submitted within 14 days of an order' });
        }

        const complaint = await Complaint.create({
            title: title.trim().slice(0, 120),
            description: description.trim().slice(0, 1000),
            orderId: order._id,
            userId: req.user.id,
            restaurantId: order.restaurantId,
            restaurantName: order.restaurantName,
            riderId: order.riderId ?? null
        });

        return res.status(201).json({ complaint });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
