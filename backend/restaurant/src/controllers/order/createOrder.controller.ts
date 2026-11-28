import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Address from '../../models/address.model';
import Cart from '../../models/cart.model';
import MenuItem from '../../models/menuItem.model';
import Order from '../../models/order.model';
import { Restaurant } from '../../models/restaurant.model';

const FREE_DELIVERY_THRESHOLD = 100;
const DELIVERY_FEE = 10;

function roundCurrency(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function calculateDistanceKm(
    start: [number, number],
    end: [number, number]
): number {
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
    const [startLongitude, startLatitude] = start;
    const [endLongitude, endLatitude] = end;
    const latitudeDelta = toRadians(endLatitude - startLatitude);
    const longitudeDelta = toRadians(endLongitude - startLongitude);
    const value =
        Math.sin(latitudeDelta / 2) ** 2 +
        Math.cos(toRadians(startLatitude)) *
        Math.cos(toRadians(endLatitude)) *
        Math.sin(longitudeDelta / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function isCoordinatePair(value: unknown): value is [number, number] {
    return (
        Array.isArray(value) &&
        value.length === 2 &&
        typeof value[0] === 'number' &&
        Number.isFinite(value[0]) &&
        value[0] >= -180 &&
        value[0] <= 180 &&
        typeof value[1] === 'number' &&
        Number.isFinite(value[1]) &&
        value[1] >= -90 &&
        value[1] <= 90
    );
}

export async function createOrder(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { addressId } = req.body ?? {};
        if (!isValidObjectId(addressId)) {
            return res.status(400).json({ message: 'A valid address id is required' });
        }

        const address = await Address.findOne({ _id: addressId, userId: req.user.id });
        if (!address) {
            return res.status(404).json({ message: 'Delivery address not found' });
        }

        const cartItems = await Cart.find({ userId: req.user.id }).sort({ createdAt: 1 });
        if (!cartItems.length) {
            return res.status(400).json({ message: 'Cart is empty' });
        }

        const restaurantId = cartItems[0].restaurantId.toString();
        if (cartItems.some(item => item.restaurantId.toString() !== restaurantId)) {
            return res.status(400).json({
                message: 'Items from multiple restaurants cannot be ordered together'
            });
        }

        const restaurant = await Restaurant.findOne({
            _id: restaurantId,
            isVerified: true,
            isBanned: { $ne: true },
            isOpen: true
        });
        if (!restaurant) {
            return res.status(409).json({ message: 'Restaurant is unavailable' });
        }

        const orderItems = [];
        for (const cartItem of cartItems) {
            const menuItem = await MenuItem.findById(cartItem.itemId);
            if (
                !menuItem ||
                menuItem.restaurantId.toString() !== restaurantId ||
                !menuItem.isAvailable ||
                !Number.isFinite(menuItem.price) ||
                menuItem.price < 0
            ) {
                return res.status(409).json({
                    message: 'One or more cart items are no longer available',
                    itemId: cartItem.itemId.toString()
                });
            }

            const price = roundCurrency(menuItem.price);
            const lineTotal = roundCurrency(price * cartItem.quantity);
            orderItems.push({
                itemId: menuItem._id,
                name: menuItem.name,
                price,
                quantity: cartItem.quantity,
                lineTotal
            });
        }

        const subTotal = roundCurrency(
            orderItems.reduce((total, item) => total + item.lineTotal, 0)
        );
        const deliveryFee = subTotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
        const restaurantCoordinates: unknown =
            restaurant.autoLocation?.coordinates;
        const addressCoordinates: unknown = address.location?.coordinates;
        if (
            !isCoordinatePair(restaurantCoordinates) ||
            !isCoordinatePair(addressCoordinates)
        ) {
            return res.status(409).json({
                message: 'A valid restaurant and delivery address location is required'
            });
        }

        const [restaurantLongitude, restaurantLatitude] = restaurantCoordinates;
        const [addressLongitude, addressLatitude] = addressCoordinates;
        const distance = calculateDistanceKm(
            [restaurantLongitude, restaurantLatitude],
            [addressLongitude, addressLatitude]
        );

        const order = await Order.create({
            userId: req.user.id,
            restaurantId: restaurant._id,
            restaurantName: restaurant.name,
            riderAmount: deliveryFee,
            distance,
            items: orderItems,
            subTotal,
            deliveryFee,
            totalAmount: roundCurrency(subTotal + deliveryFee),
            addressId: address._id,
            deliveryAddress: {
                formattedAddress: address.formatAddress,
                mobile: address.mobile,
                latitude: addressLatitude,
                longitude: addressLongitude
            }
        });

        await Cart.deleteMany({ userId: req.user.id });

        return res.status(201).json({ message: 'Order created', order });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}