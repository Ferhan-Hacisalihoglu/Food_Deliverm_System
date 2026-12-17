import mongoose, { Schema, Document } from 'mongoose';

export interface IComplaintOrder extends Document {
    userId: string;
    restaurantId: mongoose.Types.ObjectId;
    restaurantName: string;
    riderId: string | null;
    status: string;
    createdAt: Date;
}

const orderSchema = new Schema<IComplaintOrder>(
    {
        userId: { type: String, required: true },
        restaurantId: { type: Schema.Types.ObjectId, required: true },
        restaurantName: { type: String, required: true },
        riderId: { type: String, default: null },
        status: { type: String, required: true }
    },
    {
        collection: 'orders',
        strict: false,
        timestamps: true
    }
);

export const ComplaintOrder = mongoose.models.ComplaintOrder ??
    mongoose.model<IComplaintOrder>('ComplaintOrder', orderSchema);
