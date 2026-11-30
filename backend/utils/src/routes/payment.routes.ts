import express from "express";
import { createPaymentOrder, verifyPayment } from "../controller/payment.controller.js";

const router = express.Router();

router.post("/verify", verifyPayment);
router.post("/create", createPaymentOrder);

export default router;
