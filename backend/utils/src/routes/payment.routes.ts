import express from 'express';
import { createPaymentOrder, verifyPayment } from '../controllers/payment.controller';

const router = express.Router();

router.post('/verify', verifyPayment);
router.post('/create', createPaymentOrder);

export default router;
