import express from 'express';
import { addMenuItem } from '../controller/menuItems/addMenuItem.controller';
import { deleteMenuItem } from '../controller/menuItems/deleteMenuItem.controller';
import { getAllItems } from '../controller/menuItems/getAllItems.controller';
import { toogleMenuItemAvailability } from '../controller/menuItems/toogleMenuItemAvailability.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import uploadFile from '../middleware/multer';

const router = express.Router();

router.post('/new', requireAuth, requireRole('seller'), uploadFile, addMenuItem);
router.get('/all/:id', requireAuth, getAllItems);
router.delete('/:itemId', requireAuth, requireRole('seller'), deleteMenuItem);
router.put('/status/:itemId', requireAuth, requireRole('seller'), toogleMenuItemAvailability);

export default router;
