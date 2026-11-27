import axios from 'axios';
import { Request, Response } from 'express';
import getBuffer from '../../config/datauri';
import { Restaurant } from '../../models/restaurant.model';
import type { RestaurantLocation } from '../../models/restaurant.model';
import { isValidRestaurantId, parseLocation, parsePhoneNumber } from './restaurant.validation';

export async function updateRestaurantHandler(req: Request, res: Response) {
    try {
        const { restaurantId } = req.params;

        if (!isValidRestaurantId(restaurantId)) {
            return res.status(400).json({ message: 'Invalid restaurant id' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { name, description, phone: phoneInput, autoLocation } = req.body;
        const updates: {
            name?: string;
            description?: string;
            image?: string;
            phone?: number;
            autoLocation?: RestaurantLocation;
        } = {};

        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Name must be a non-empty string' });
            }
            updates.name = name.trim();
        }

        if (description !== undefined) {
            if (typeof description !== 'string') {
                return res.status(400).json({ message: 'Description must be a string' });
            }
            updates.description = description;
        }

        if (req.body.image !== undefined) {
            return res.status(400).json({ message: 'Upload the image using the file field' });
        }

        if (phoneInput !== undefined) {
            const phone = parsePhoneNumber(phoneInput);
            if (phone === null) {
                return res.status(400).json({ message: 'Phone must be a number' });
            }
            updates.phone = phone;
        }

        if (autoLocation !== undefined) {
            const location = parseLocation(autoLocation);
            if (!location) {
                return res.status(400).json({ message: 'A valid Point location is required' });
            }
            updates.autoLocation = location;
        }

        if (req.file) {
            const fileBuffer = getBuffer(req.file);

            if (!fileBuffer?.content) {
                return res.status(500).json({ message: 'Failed to create file buffer' });
            }

            const { data: uploadResponse } = await axios.post(
                `${process.env.UTILS_SERVICE_URL}/api/upload`,
                { buffer: fileBuffer.content }
            );
            const image = uploadResponse?.data?.secure_url;

            if (!image) {
                return res.status(502).json({ message: 'Image upload failed' });
            }

            updates.image = image;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: 'No valid restaurant fields to update' });
        }

        const restaurant = await Restaurant.findOneAndUpdate(
            { _id: restaurantId, ownerId: req.user.id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        return res.status(200).json({
            message: 'Restaurant updated successfully',
            restaurant
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}