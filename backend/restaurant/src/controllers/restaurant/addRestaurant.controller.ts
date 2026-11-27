import axios from 'axios';
import { Request, Response } from 'express';
import getBuffer from '../../config/datauri';
import { Restaurant } from '../../models/restaurant.model';
import { parseLocation, parsePhoneNumber } from './restaurant.validation';

export async function addRestaurantHandler(req: Request, res: Response) {
    try {
        const { name, description, phone: phoneInput, autoLocation } = req.body;
        const phone = parsePhoneNumber(phoneInput);

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            phone === null ||
            (description !== undefined && typeof description !== 'string')
        ) {
            return res.status(400).json({ message: 'Invalid restaurant data' });
        }

        if (!req.file) {
            return res.status(400).json({ message: 'Restaurant image file is required' });
        }

        const location = parseLocation(autoLocation);

        if (!location) {
            return res.status(400).json({ message: 'A valid Point location is required' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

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

        const restaurant = await Restaurant.create({
            name: name.trim(),
            description,
            image,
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