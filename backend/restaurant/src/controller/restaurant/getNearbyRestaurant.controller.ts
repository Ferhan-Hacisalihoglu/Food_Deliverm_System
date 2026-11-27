import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import { parseCoordinate } from './restaurant.validation';

const nearbyRadiusMeters = 20_000;

export async function getNearbyRestaurantHandler(req: Request, res: Response) {
    try {
        const latitude = parseCoordinate(req.query.latitude, -90, 90);
        const longitude = parseCoordinate(req.query.longitude, -180, 180);

        if (latitude === null || longitude === null) {
            return res.status(400).json({
                message: 'Valid latitude and longitude query parameters are required'
            });
        }

        const restaurants = await Restaurant.find({
            isVerified: true,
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
        });

        return res.status(200).json({ restaurants });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}