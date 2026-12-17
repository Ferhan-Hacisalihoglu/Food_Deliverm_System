import { Request, Response } from 'express';
import Order from '../../models/order.model';
import Restaurant from '../../models/restaurant.model';
import { distanceKm, parseCoordinate } from '../../utils/geo';
import { ORDER_LIST_FIELDS } from '../../utils/orderFields';

const NEARBY_RADIUS_KM = 50;

export async function getOrders(req: Request, res: Response) {
    if (!req.user) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const riderId = req.user.id;

    const latitude = parseCoordinate(req.query.latitude, -90, 90);
    const longitude = parseCoordinate(req.query.longitude, -180, 180);

    if (req.query.latitude !== undefined || req.query.longitude !== undefined) {
        if (latitude === null || longitude === null) {
            return res.status(400).json({
                message: 'Valid latitude and longitude query parameters are required'
            });
        }
    }

    try {
        const orders = await Order.find({
            $or: [
                { status: 'ready_for_rider', riderId: null },
                {
                    riderId,
                    status: { $in: ['rider_assigned', 'picked_up'] }
                }
            ]
        })
            .select(ORDER_LIST_FIELDS)
            .sort({ createdAt: -1 });

        const restaurantIds = orders.map(order => order.restaurantId);
        const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } });
        const restaurantById = new Map(
            restaurants.map(restaurant => [restaurant._id.toString(), restaurant])
        );

        const riderPosition: [number, number] | null =
            latitude !== null && longitude !== null ? [longitude, latitude] : null;

        const result = orders.flatMap(order => {
            const restaurant = restaurantById.get(order.restaurantId.toString());
            const coordinates = restaurant?.autoLocation?.coordinates;
            const hasCoordinates =
                Array.isArray(coordinates) &&
                coordinates.length === 2 &&
                typeof coordinates[0] === 'number' &&
                typeof coordinates[1] === 'number';

            const pickupDistanceKm =
                hasCoordinates && riderPosition
                    ? distanceKm(riderPosition, [coordinates[0], coordinates[1]])
                    : null;

            const isOwnDelivery = order.riderId === riderId;

            if (
                !isOwnDelivery &&
                riderPosition &&
                (pickupDistanceKm === null || pickupDistanceKm > NEARBY_RADIUS_KM)
            ) {
                return [];
            }

            return [{
                ...order.toObject(),
                restaurantAddress: restaurant?.autoLocation?.formattedAddress ?? null,
                restaurantPhone: restaurant?.phone ?? null,
                restaurantCoordinates: hasCoordinates ? coordinates : null,
                pickupDistanceKm
            }];
        });

        return res.status(200).json({ orders: result });
    } catch (error) {
        console.error('Failed to fetch rider orders:', error);
        return res.status(500).json({ message: 'Failed to fetch orders' });
    }
}
