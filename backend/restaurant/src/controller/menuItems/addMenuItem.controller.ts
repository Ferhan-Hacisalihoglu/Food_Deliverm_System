import axios from 'axios';
import { Request, Response } from 'express';
import getBuffer from '../../config/datauri';
import MenuItem from '../../models/menuItem.model';
import { Restaurant } from '../../models/restaurant.model';
import { isValidRestaurantId } from '../restaurant/restaurant.validation';

export async function addMenuItem(req: Request, res: Response) {
    try {
        const { restaurantId, name, description, price: priceInput } = req.body;

        if (!isValidRestaurantId(restaurantId)) {
            return res.status(400).json({ message: 'Valid restaurantId is required' });
        }

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({ message: 'Menu item name is required' });
        }

        if (description !== undefined && typeof description !== 'string') {
            return res.status(400).json({ message: 'Description must be a string' });
        }

        const price = typeof priceInput === 'number'
            ? priceInput
            : typeof priceInput === 'string' && priceInput.trim()
                ? Number(priceInput)
                : NaN;

        if (!Number.isFinite(price) || price <= 0) {
            return res.status(400).json({ message: 'Price must be a positive number' });
        }

        if (!req.file) {
            return res.status(400).json({ message: 'Menu item image file is required' });
        }

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const restaurant = await Restaurant.findOne({
            _id: restaurantId,
            ownerId: req.user.id,
            isBanned: { $ne: true }
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Restaurant not found' });
        }

        const serviceUrl = process.env.UTILS_SERVICE_URL;

        if (!serviceUrl) {
            return res.status(502).json({ message: 'Menu item image upload failed' });
        }

        let imageUrl: string;

        try {
            const serviceBaseUrl = serviceUrl.replace(/\/+$/, '');
            const uploadUrl = serviceBaseUrl.endsWith('/api')
                ? `${serviceBaseUrl}/upload`
                : `${serviceBaseUrl}/api/upload`;
            const fileBuffer = getBuffer(req.file);

            if (!fileBuffer?.content) {
                return res.status(500).json({ message: 'Failed to create file buffer' });
            }

            const { data: uploadResponse } = await axios.post<{
                data?: { secure_url?: string };
            }>(uploadUrl, { buffer: fileBuffer.content }, { timeout: 30_000 });
            const uploadedImageUrl = uploadResponse.data?.secure_url;

            if (!uploadedImageUrl) {
                return res.status(502).json({ message: 'Menu item image upload failed' });
            }
            imageUrl = uploadedImageUrl;
        } catch (error) {
            console.error('Menu item image upload failed', error);
            return res.status(502).json({ message: 'Menu item image upload failed' });
        }

        const menuItem = await MenuItem.create({
            restaurantId,
            name: name.trim(),
            description,
            price,
            image: imageUrl
        });

        return res.status(201).json({
            message: 'Menu item created successfully',
            menuItem
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}