import mongoose, { Schema, Document } from 'mongoose';

export const orderStatuses = [
    'placed',
    'accepted',
    'preparing',
    'ready_for_rider',
    'rider_assigned',
    'picked_up',
    'delivered',
    'cancelled'
] as const;

export type OrderStatus = typeof orderStatuses[number];

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface IOrderItem {
    itemId: mongoose.Types.ObjectId;
    name: string;
    price: number;
    quantity: number;
    lineTotal: number;
}

export interface IDeliveryAddress {
    formattedAddress: string;
    mobile: number;
    latitude: number;
    longitude: number;
}

export interface IOrder extends Document {
    userId: string;
    restaurantId: mongoose.Types.ObjectId;
    restaurantName: string;
    riderId: string | null;
    riderName: string | null;
    riderPhone: number | null;
    riderAmount: number;
    distance: number;
    items: IOrderItem[];
    subTotal: number;
    deliveryFee: number;
    totalAmount: number;
    addressId: mongoose.Types.ObjectId;
    deliveryAddress: IDeliveryAddress;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
}

const orderSchema = new Schema<IOrder>(
    {
        userId: { type: String, required: true, index: true },
        restaurantId: {
            type: Schema.Types.ObjectId,
            ref: 'Restaurant',
            required: true,
            index: true
        },
        restaurantName: { type: String, required: true },
        riderId: { type: String, default: null },
        riderName: { type: String, default: null },
        riderPhone: { type: Number, default: null },
        riderAmount: { type: Number, required: true, min: 0 },
        distance: { type: Number, required: true, min: 0 },
        items: {
            type: [{
                itemId: {
                    type: Schema.Types.ObjectId,
                    ref: 'MenuItem',
                    required: true
                },
                name: { type: String, required: true },
                price: { type: Number, required: true, min: 0 },
                quantity: { type: Number, required: true, min: 1 },
                lineTotal: { type: Number, required: true, min: 0 }
            }],
            required: true,
            validate: {
                validator: (items: unknown[]) => items.length > 0,
                message: 'An order must contain at least one item'
            }
        },
        subTotal: { type: Number, required: true, min: 0 },
        deliveryFee: { type: Number, required: true, min: 0 },
        totalAmount: { type: Number, required: true, min: 0 },
        addressId: {
            type: Schema.Types.ObjectId,
            ref: 'Address',
            required: true
        },
        deliveryAddress: {
            formattedAddress: { type: String, required: true },
            mobile: { type: Number, required: true },
            latitude: { type: Number, required: true },
            longitude: { type: Number, required: true }
        },
        status: {
            type: String,
            enum: orderStatuses,
            default: 'placed',
            required: true
        },
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'failed'],
            default: 'pending',
            required: true
        }
    },
    { timestamps: true }
);

orderSchema.index({ restaurantId: 1, createdAt: -1 });
orderSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IOrder>('Order', orderSchema);