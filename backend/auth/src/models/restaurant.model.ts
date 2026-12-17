import mongoose, { Schema, Document } from 'mongoose';

export interface IComplaintRestaurant extends Document {
    name: string;
    ownerId: string;
}

const restaurantSchema = new Schema<IComplaintRestaurant>(
    {
        name: { type: String, required: true },
        ownerId: { type: String, required: true }
    },
    {
        collection: 'restaurants',
        strict: false,
        timestamps: true
    }
);

export const ComplaintRestaurant = mongoose.models.ComplaintRestaurant ??
    mongoose.model<IComplaintRestaurant>('ComplaintRestaurant', restaurantSchema);
