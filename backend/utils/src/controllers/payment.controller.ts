import { Request, Response } from 'express';
import axios from 'axios';
import { getChannel } from '../config/rabbitmq';

interface PaymentOrder {
    paymentStatus?: string;
    status?: string;
}

function getRestaurantApiBaseUrl(): string | null {
    const serviceUrl = process.env.RESTAURANT_SERVICE_URL;

    if (!serviceUrl) {
        return null;
    }

    const serviceBaseUrl = serviceUrl.replace(/\/+$/, '');
    return serviceBaseUrl.endsWith('/api') ? serviceBaseUrl : `${serviceBaseUrl}/api`;
}

function readOrderId(req: Request): string | null {
    const { orderId } = req.body ?? {};
    return typeof orderId === 'string' && orderId.trim() ? orderId.trim() : null;
}

async function fetchPaymentOrder(
    apiBaseUrl: string,
    orderId: string,
    authorization: string
) {
    const { data } = await axios.get<{ order?: PaymentOrder }>(
        `${apiBaseUrl}/orders/${encodeURIComponent(orderId)}/payment`,
        {
            headers: { Authorization: authorization },
            timeout: 5_000,
        }
    );

    return data;
}

function handleServiceError(error: unknown, res: Response, fallbackMessage: string) {
    if (axios.isAxiosError(error)) {
        return res
            .status(error.response?.status ?? 503)
            .json({ message: error.response?.data?.message ?? 'Restaurant service unavailable' });
    }

    console.error(error);
    return res.status(500).json({ message: fallbackMessage });
}

export const createPaymentOrder = async (req: Request, res: Response) => {
    try {
        const orderId = readOrderId(req);
        if (!orderId) {
            return res.status(400).json({ message: 'Order id is required' });
        }

        const apiBaseUrl = getRestaurantApiBaseUrl();
        if (!apiBaseUrl) {
            return res.status(503).json({ message: 'Restaurant service is not configured' });
        }

        const authorization = req.headers.authorization;
        if (!authorization) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const data = await fetchPaymentOrder(apiBaseUrl, orderId, authorization);
        return res.json(data);
    } catch (error) {
        return handleServiceError(error, res, 'Failed to create payment order');
    }
};

export const verifyPayment = async (req: Request, res: Response) => {
    try {
        const orderId = readOrderId(req);
        if (!orderId) {
            return res.status(400).json({ message: 'Order id is required' });
        }

        const apiBaseUrl = getRestaurantApiBaseUrl();
        if (!apiBaseUrl) {
            return res.status(503).json({ message: 'Restaurant service is not configured' });
        }

        const authorization = req.headers.authorization;
        if (!authorization) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const data = await fetchPaymentOrder(apiBaseUrl, orderId, authorization);

        if (!data.order) {
            return res.status(502).json({ message: 'Invalid restaurant payment response' });
        }

        if (data.order.status === 'cancelled') {
            return res.status(409).json({ message: 'Cancelled orders cannot be paid' });
        }

        if (data.order.paymentStatus === 'paid') {
            return res.json({ success: true, message: 'Payment was already verified' });
        }

        const channel = getChannel();
        const queue = process.env.PAYMENT_QUEUE;

        if (!channel || !queue) {
            return res.status(503).json({ message: 'Payment queue is not available' });
        }

        await channel.assertQueue(queue, { durable: true });

        channel.sendToQueue(
            queue,
            Buffer.from(
                JSON.stringify({
                    type: 'payment_success',
                    data: { orderId },
                })
            ),
            { persistent: true }
        );

        return res.json({ success: true, message: 'Payment verified successfully' });
    } catch (error) {
        return handleServiceError(error, res, 'Failed to verify payment');
    }
};
