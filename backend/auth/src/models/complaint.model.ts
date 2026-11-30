import mongoose, { Schema, Document, model } from 'mongoose';

export interface IComplaint extends Document {
    description: string;
    resturantId?: mongoose.Types.ObjectId;
    userId?: mongoose.Types.ObjectId;
    isArchived: boolean;
}

const complaintSchema = new Schema<IComplaint>(
    {
        description: {
            type: String,
            required: true,
        },
        resturantId: {
            type: Schema.Types.ObjectId,
            ref: 'Restaurant'
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: 'User'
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