import mongoose, { Schema, Document } from 'mongoose';

export interface IAddress extends Document {
    userId: string;
    mobile: number;
    formatAddress: string;
    location: {
        type: 'Point';
        coordinates: number[];
    };
}

const schema = new Schema<IAddress>({
    userId: { type: String, required: true },
    mobile: { type: Number, required: true },
    formatAddress: { type: String, required: true },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: { type: [Number], required: true }
    },
}, { timestamps: true });

export default mongoose.model<IAddress>('Address', schema);