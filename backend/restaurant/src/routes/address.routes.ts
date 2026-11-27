import express from 'express';
import { addAddress } from '../controllers/address/addAddress.controller';
import { deleteAddress } from '../controllers/address/deleteAddress.controller';
import { getMyAddresses } from '../controllers/address/getMyAddresses.controller';
import { updateAddress } from '../controllers/address/updateAddress.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = express.Router();

router.post('/new', requireAuth, requireRole('user'), addAddress);
router.get('/all/:id', requireAuth, requireRole('user'), getMyAddresses);
router.delete('/:id', requireAuth, requireRole('user'), deleteAddress);
router.put('/:id', requireAuth, requireRole('user'), updateAddress);

export default router;
