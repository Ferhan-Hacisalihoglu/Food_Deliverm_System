import express from 'express';
import { addMenuItem } from '../controllers/menuItems/addMenuItem.controller';
import { deleteMenuItem } from '../controllers/menuItems/deleteMenuItem.controller';
import { getAllItems } from '../controllers/menuItems/getAllItems.controller';
import { toggleMenuItemAvailability } from '../controllers/menuItems/toggleMenuItemAvailability.controller';
import { updateMenuItem } from '../controllers/menuItems/updateMenuItem.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import uploadFile from '../middleware/multer';

const router = express.Router();

router.post('/new', requireAuth, requireRole('seller'), uploadFile, addMenuItem);
router.get('/all/:id', requireAuth, requireRole(['user', 'seller']), getAllItems);
router.delete('/:itemId', requireAuth, requireRole('seller'), deleteMenuItem);
router.put('/status/:itemId', requireAuth, requireRole('seller'), toggleMenuItemAvailability);
router.put('/:itemId', requireAuth, requireRole('seller'), uploadFile, updateMenuItem);

export default router;
