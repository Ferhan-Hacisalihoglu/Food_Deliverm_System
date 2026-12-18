import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import {
    buildNearbyCacheKey,
    cacheRestaurants,
    getCachedRestaurants,
    getRestaurantCacheVersion
} from '../../lib/restaurantCache';
import { parseCoordinate } from './restaurant.validation';

const nearbyRadiusMeters = 50_000;
const allRestaurantsLimit = 100;

export async function getNearbyRestaurantHandler(req: Request, res: Response) {
    try {
        const hasLatitude = req.query.latitude !== undefined;
        const hasLongitude = req.query.longitude !== undefined;
        const hasCoordinates = hasLatitude || hasLongitude;

        let latitude: number | null = null;
        let longitude: number | null = null;

        if (hasCoordinates) {
            latitude = parseCoordinate(req.query.latitude, -90, 90);
            longitude = parseCoordinate(req.query.longitude, -180, 180);

            if (latitude === null || longitude === null) {
                return res.status(400).json({
                    message: 'Valid latitude and longitude query parameters are required'
                });
            }
        }

        const version = await getRestaurantCacheVersion();
        const cacheKey = buildNearbyCacheKey(
            version,
            latitude,
            longitude,
            hasCoordinates ? nearbyRadiusMeters : undefined
        );
        const cached = await getCachedRestaurants<Record<string, unknown>>(cacheKey);

        if (cached) {
            return res.status(200).json({ restaurants: cached });
        }

        const restaurants = hasCoordinates && latitude !== null && longitude !== null
            ? await Restaurant.find({
                isBanned: { $ne: true },
                autoLocation: {
                    $near: {
                        $geometry: {
                            type: 'Point',
                            coordinates: [longitude, latitude]
                        },
                        $maxDistance: nearbyRadiusMeters
                    }
                }
            }).lean()
            : await Restaurant.find({ isBanned: { $ne: true } })
                .sort({ createdAt: -1 })
                .limit(allRestaurantsLimit)
                .lean();

        await cacheRestaurants(cacheKey, restaurants);

        return res.status(200).json({ restaurants });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
