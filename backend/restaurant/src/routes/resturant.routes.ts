import { Router } from 'express';
import { addRestaurantHandler } from '../controller/restaurant/addRestaurant.controller';
import { deleteRestaurantHandler } from '../controller/restaurant/deleteRestaurent.controller';
import { fetchMyRestaurantHandler } from '../controller/restaurant/fetchMyRestaurant.controller';
import { fetchSingleRestaurantHandler } from '../controller/restaurant/fetchSingleRestaurant.controller';
import { getNearbyRestaurantHandler } from '../controller/restaurant/getNearbyRestaurant.controller';
import { updateRestaurantHandler } from '../controller/restaurant/updateRestaurant.controller';
import { updateStatusRestaurantHandler } from '../controller/restaurant/updateStatusRestaurant.controller';
import requireAuth from '../middleware/requireAuth';
import requireRole from '../middleware/requireRole';

const router = Router();

router.post('/', requireAuth, requireRole('seller'), addRestaurantHandler);
router.get('/nearby', requireAuth, getNearbyRestaurantHandler);
router.get('/my', requireAuth, requireRole('seller'), fetchMyRestaurantHandler);
router.get('/:restaurantId', requireAuth, fetchSingleRestaurantHandler);
router.put('/:restaurantId', requireAuth, requireRole('seller'), updateRestaurantHandler);
router.patch('/:restaurantId/status', requireAuth, requireRole('seller'), updateStatusRestaurantHandler);
router.delete('/:restaurantId', requireAuth, requireRole('seller'), deleteRestaurantHandler);

export default router;