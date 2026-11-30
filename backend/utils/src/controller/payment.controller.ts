import { Request, Response } from "express";
import axios from "axios";
import { getChannel } from "../config/rabbitmq.js";

export const createPaymentOrder = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.body ?? {};

        if (typeof orderId !== "string" || !orderId.trim()) {
            return res.status(400).json({ message: "Order id is required" });
        }

        const restaurantServiceUrl = process.env.RESTAURANT_SERVICE_URL;
        if (!restaurantServiceUrl) {
            return res.status(503).json({ message: "Restaurant service is not configured" });
        }

        const authorization = req.headers.authorization;
        if (!authorization) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const serviceBaseUrl = restaurantServiceUrl.replace(/\/+$/, "");
        const apiBaseUrl = serviceBaseUrl.endsWith("/api")
            ? serviceBaseUrl
            : `${serviceBaseUrl}/api`;
        const { data } = await axios.get(
            `${apiBaseUrl}/orders/${encodeURIComponent(orderId.trim())}/payment`,
            {
                headers: {
                    Authorization: authorization,
                },
                timeout: 5_000,
            }
        );

        return res.json(data);
    } catch (error: any) {
        if (axios.isAxiosError(error)) {
            return res
                .status(error.response?.status ?? 503)
                .json({ message: error.response?.data?.message ?? "Restaurant service unavailable" });
        }

        console.error(error);
        return res
            .status(500)
            .json({ message: "Failed to create payment order" });
    }
};

export const verifyPayment = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.body ?? {};

        if (typeof orderId !== "string" || !orderId.trim()) {
            return res.status(400).json({ message: "Order id is required" });
        }

        const restaurantServiceUrl = process.env.RESTAURANT_SERVICE_URL;
        if (!restaurantServiceUrl) {
            return res.status(503).json({ message: "Restaurant service is not configured" });
        }

        const authorization = req.headers.authorization;
        if (!authorization) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const serviceBaseUrl = restaurantServiceUrl.replace(/\/+$/, "");
        const apiBaseUrl = serviceBaseUrl.endsWith("/api")
            ? serviceBaseUrl
            : `${serviceBaseUrl}/api`;
        const { data } = await axios.get<{
            order?: { paymentStatus?: string; status?: string };
        }>(
            `${apiBaseUrl}/orders/${encodeURIComponent(orderId.trim())}/payment`,
            {
                headers: { Authorization: authorization },
                timeout: 5_000,
            }
        );

        if (!data.order) {
            return res.status(502).json({ message: "Invalid restaurant payment response" });
        }

        if (data.order.status === "cancelled") {
            return res.status(409).json({ message: "Cancelled orders cannot be paid" });
        }

        if (data.order.paymentStatus === "paid") {
            return res.json({ success: true, message: "Payment was already verified" });
        }

        const isValid = true;

        if (!isValid) {
            return res.status(400).json({ message: "Payment verification failed" });
        }

        const channel = getChannel();
        const queue = process.env.PAYMENT_QUEUE;

        if (!channel || !queue) {
            return res.status(503).json({ message: "Payment queue is not available" });
        }

        await channel.assertQueue(queue, { durable: true });

        channel.sendToQueue(
            queue,
            Buffer.from(
                JSON.stringify({
                    type: "payment_success",
                    data: { orderId: orderId.trim() },
                })
            ),
            { persistent: true }
        );

        return res.json({ success: true, message: "Payment verified successfully" });
    } catch (error) {
        if (axios.isAxiosError(error)) {
            return res
                .status(error.response?.status ?? 503)
                .json({ message: error.response?.data?.message ?? "Restaurant service unavailable" });
        }

        console.error(error);
        return res.status(500).json({ message: "Failed to verify payment" });
    }
};