import express from 'express';
import { createPaymentOrder, verifyPayment } from '../controllers/payment.controller';
import requireAuth from '../middleware/requireAuth';

const router = express.Router();

router.use(requireAuth);
router.post('/verify', verifyPayment);
router.post('/create', createPaymentOrder);

export default router;
