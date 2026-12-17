import mongoose, { Schema, Document } from 'mongoose';

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                role?: string;
                roleName?: string | null;
                permissions?: string[];
            };
        }
    }
}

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

export interface IRiderOrder extends Document {
    riderId: string | null;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
}

const orderSchema = new Schema<IRiderOrder>(
    {
        riderId: {
            type: String,
            default: null,
            index: true
        },
        status: {
            type: String,
            enum: orderStatuses,
            required: true,
            index: true
        },
        paymentStatus: {
            type: String,
            enum: ['pending', 'paid', 'failed'],
            required: true,
            index: true
        }
    },
    {
        collection: 'orders',
        strict: false,
        timestamps: true
    }
);

export default mongoose.models.RiderOrder ??
    mongoose.model<IRiderOrder>('RiderOrder', orderSchema);