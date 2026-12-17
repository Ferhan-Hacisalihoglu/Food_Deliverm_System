import { Request, Response } from 'express';
import MenuItem from '../../models/menuItem.model';
import { Restaurant } from '../../models/restaurant.model';
import { uploadImageToUtils } from '../../services/uploadImage';
import { isValidRestaurantId } from '../restaurant/restaurant.validation';

export async function updateMenuItem(req: Request, res: Response) {
    try {
        const { itemId } = req.params;
        const { name, description, price: priceInput } = req.body;

        if (!isValidRestaurantId(itemId)) {
            return res.status(400).json({ message: 'Invalid menu item id' });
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

        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const menuItem = await MenuItem.findById(itemId);

        if (!menuItem) {
            return res.status(404).json({ message: 'Menu item not found' });
        }

        const restaurant = await Restaurant.findOne({
            _id: menuItem.restaurantId,
            ownerId: req.user.id,
            isBanned: { $ne: true }
        });

        if (!restaurant) {
            return res.status(404).json({ message: 'Menu item not found' });
        }

        let imageUrl: string | undefined;

        if (req.file) {
            const uploadedImageUrl = await uploadImageToUtils(req.file);

            if (!uploadedImageUrl) {
                return res.status(502).json({ message: 'Menu item image upload failed' });
            }

            imageUrl = uploadedImageUrl;
        }

        menuItem.name = name.trim();
        menuItem.description = description;
        menuItem.price = price;

        if (imageUrl) {
            menuItem.image = imageUrl;
        }

        await menuItem.save();

        return res.status(200).json({
            message: 'Menu item updated successfully',
            menuItem
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
