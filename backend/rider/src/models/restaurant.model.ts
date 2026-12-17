import mongoose, { Schema, Document } from 'mongoose';

export interface IRiderRestaurant extends Document {
    name: string;
    phone: number;
    autoLocation?: {
        type: 'Point';
        coordinates: [number, number];
        formattedAddress?: string;
    };
}

const restaurantSchema = new Schema<IRiderRestaurant>(
    {
        name: { type: String, required: true },
        phone: { type: Number, required: true },
        autoLocation: {
            type: {
                type: String,
                enum: ['Point']
            },
            coordinates: {
                type: [Number]
            },
            formattedAddress: {
                type: String
            }
        }
    },
    {
        collection: 'restaurants',
        strict: false,
        timestamps: true
    }
);

export default mongoose.models.RiderRestaurant ??
    mongoose.model<IRiderRestaurant>('RiderRestaurant', restaurantSchema);
