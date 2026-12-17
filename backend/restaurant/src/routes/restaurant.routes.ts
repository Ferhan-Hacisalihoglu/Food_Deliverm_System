import { Router } from 'express';
import { addRestaurantHandler } from '../controllers/restaurant/addRestaurant.controller';
import { deleteRestaurantHandler } from '../controllers/restaurant/deleteRestaurant.controller';
import { fetchMyRestaurantHandler } from '../controllers/restaurant/fetchMyRestaurant.controller';
import { fetchSingleRestaurantHandler } from '../controllers/restaurant/fetchSingleRestaurant.controller';
import { getNearbyRestaurantHandler } from '../controllers/restaurant/getNearbyRestaurant.controller';
import { updateRestaurantHandler } from '../controllers/restaurant/updateRestaurant.controller';
import { updateStatusRestaurantHandler } from '../controllers/restaurant/updateStatusRestaurant.controller';
import { updateUserBanStatusHandler } from '../controllers/restaurant/updateUserBanStatus.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';
import uploadFile from '../middleware/multer';

const router = Router();

router.patch('/internal/users/:userId/ban', requireAuth, requireRole('admin'), updateUserBanStatusHandler);
router.post('/new', requireAuth, requireRole('seller'), uploadFile, addRestaurantHandler);
router.get('/nearby', requireAuth, requireRole('user'), getNearbyRestaurantHandler);
router.get('/my', requireAuth, requireRole('seller'), fetchMyRestaurantHandler);
router.get('/:restaurantId', requireAuth, requireRole('user'), fetchSingleRestaurantHandler);
router.put('/:restaurantId', requireAuth, requireRole('seller'), uploadFile, updateRestaurantHandler);
router.patch('/:restaurantId/status', requireAuth, requireRole('seller'), updateStatusRestaurantHandler);
router.delete('/:restaurantId', requireAuth, requireRole('seller'), deleteRestaurantHandler);

export default router;
