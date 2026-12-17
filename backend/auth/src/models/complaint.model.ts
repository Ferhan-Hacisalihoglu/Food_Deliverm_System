import mongoose, { Schema, Document, model } from 'mongoose';

export interface IComplaint extends Document {
    title: string;
    description: string;
    orderId: mongoose.Types.ObjectId;
    userId: mongoose.Types.ObjectId;
    restaurantId?: mongoose.Types.ObjectId;
    restaurantName?: string;
    riderId?: string | null;
    isArchived: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const complaintSchema = new Schema<IComplaint>(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            required: true,
            trim: true
        },
        orderId: {
            type: Schema.Types.ObjectId,
            ref: 'Order',
            required: true
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        restaurantId: {
            type: Schema.Types.ObjectId,
            ref: 'Restaurant',
            required: true
        },
        restaurantName: {
            type: String
        },
        riderId: {
            type: String,
            default: null
        },
        isArchived: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

export const Complaint = model<IComplaint>('Complaint', complaintSchema);
