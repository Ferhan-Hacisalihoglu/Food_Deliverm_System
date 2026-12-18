import { Request, Response } from 'express';
import axios from 'axios';
import { getRedisClient } from '../config/redis';
import { enqueueOrderEvent } from '../utils/orderEventQueue';

const IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60;
const MAX_IDEMPOTENCY_KEY_LENGTH = 128;

interface PaymentOrder {
    id?: string;
    userId?: string;
    paymentStatus?: string;
    status?: string;
}

function readUserId(req: Request): string | null {
    const user = (req as Request & { user?: { id?: unknown } }).user;
    return typeof user?.id === 'string' && user.id ? user.id : null;
}

type IdempotencyKeyResult = { valid: true; key: string | null } | { valid: false };

function readIdempotencyKey(req: Request): IdempotencyKeyResult {
    const raw = req.header('Idempotency-Key');

    if (raw === undefined) {
        return { valid: true, key: null };
    }

    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH || !/^[A-Za-z0-9._:-]+$/.test(trimmed)) {
        return { valid: false };
    }

    return { valid: true, key: trimmed };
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

        const userId = readUserId(req);
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const idempotency = readIdempotencyKey(req);
        if (!idempotency.valid) {
            return res.status(400).json({
                message: 'Idempotency-Key must be 1-128 characters using letters, digits, dot, underscore, colon or hyphen'
            });
        }
        const idempotencyKey = idempotency.key;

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

        if (data.order.id !== orderId || data.order.userId !== userId) {
            return res.status(403).json({ message: 'You do not own this order' });
        }

        if (data.order.status === 'cancelled') {
            return res.status(409).json({ message: 'Cancelled orders cannot be paid' });
        }

        if (data.order.paymentStatus === 'paid') {
            return res.json({ success: true, message: 'Payment was already verified' });
        }

        const redis = getRedisClient();
        const redisKey = `payment:verify:${idempotencyKey ?? `order:${orderId}`}`;
        const claim = JSON.stringify({ orderId, userId });
        let claimed: string | null;
        try {
            claimed = await redis.set(redisKey, claim, {
                NX: true,
                EX: IDEMPOTENCY_TTL_SECONDS
            });
        } catch (error) {
            console.error('Could not check payment idempotency:', error);
            return res.status(503).json({ message: 'Payment service is unavailable' });
        }

        if (claimed !== 'OK') {
            let existing: { orderId?: unknown; userId?: unknown } | null = null;
            try {
                const raw = await redis.get(redisKey);
                existing = raw ? JSON.parse(raw) : null;
            } catch (error) {
                console.error('Could not read payment idempotency record:', error);
                return res.status(503).json({ message: 'Payment service is unavailable' });
            }

            if (existing?.orderId === orderId && existing?.userId === userId) {
                return res.status(202).json({
                    success: true,
                    message: 'Payment verification already queued'
                });
            }

            return res.status(409).json({
                message: 'Idempotency-Key was already used for another payment request'
            });
        }

        try {
            await enqueueOrderEvent('payment', 'payment_success', { orderId });
        } catch (error) {
            console.error('Payment was verified but its event could not be queued:', error);
            try {
                await redis.del(redisKey);
            } catch (delError) {
                console.error('Could not release payment idempotency key:', delError);
            }
            return res.status(503).json({
                message: 'Payment was verified, but its event could not be queued'
            });
        }

        return res.status(202).json({
            success: true,
            message: 'Payment verification queued'
        });
    } catch (error) {
        return handleServiceError(error, res, 'Failed to verify payment');
    }
};
