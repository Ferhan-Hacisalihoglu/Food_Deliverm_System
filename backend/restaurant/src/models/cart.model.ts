import mongoose, { Schema, Document } from 'mongoose';

export interface ICart extends Document {
    userId: string;
    restaurantId: mongoose.Types.ObjectId;
    itemId: mongoose.Types.ObjectId;
    quantity: number;
}

const schema = new Schema<ICart>(
    {
        userId: { type: String, required: true, index: true },
        restaurantId: {
            type: Schema.Types.ObjectId,
            ref: 'Restaurant',
            required: true,
            index: true
        },
        itemId: {
            type: Schema.Types.ObjectId,
            ref: 'MenuItem',
            required: true
        },
        quantity: { type: Number, required: true, default: 1, min: 1 }
    },
    { timestamps: true }
);

schema.index({ userId: 1, restaurantId: 1, itemId: 1 }, { unique: true });

export default mongoose.model<ICart>('Cart', schema);