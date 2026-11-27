import { Request, Response } from 'express';
import { Restaurant } from '../../models/restaurant.model';
import { parseLocation } from './restaurant.validation';

export async function addRestaurantHandler(req: Request, res: Response) {
    try {
        const { name, description, image, phone, autoLocation } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof image !== 'string' ||
            !image.trim() ||
            typeof phone !== 'number' ||
            !Number.isFinite(phone) ||
            (description !== undefined && typeof description !== 'string')
        ) {
            return res.status(400).json({ message: 'Invalid restaurant data' });
        }

        const location = parseLocation(autoLocation);

        if (!location) {
            return res.status(400).json({ message: 'A valid Point location is required' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const restaurant = await Restaurant.create({
            name: name.trim(),
            description,
            image: image.trim(),
            phone,
            ownerId: req.user.id,
            isVerified: false,
            autoLocation: location
        });

        return res.status(201).json({
            message: 'Restaurant created successfully',
            restaurant
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}