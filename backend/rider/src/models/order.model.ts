import mongoose, { Schema } from 'mongoose';

const orderStatuses = [
    'placed',
    'accepted',
    'preparing',
    'ready_for_rider',
    'rider_assigned',
    'picked_up',
    'delivered',
    'cancelled'
] as const;

const orderSchema = new Schema(
    {
        riderId: { type: String, default: null, index: true },
        status: { type: String, enum: orderStatuses, required: true, index: true },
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
    mongoose.model('RiderOrder', orderSchema);
