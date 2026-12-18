import mongoose, { Document, Schema } from 'mongoose';

export type OrderOutboxDestination = 'lifecycle';

export interface IOrderOutboxEvent extends Document {
    eventId: string;
    type: string;
    destination: OrderOutboxDestination;
    data: Record<string, unknown>;
    attempts: number;
    leaseUntil?: Date;
    publishedAt?: Date;
}

const orderOutboxSchema = new Schema<IOrderOutboxEvent>(
    {
        eventId: { type: String, required: true, unique: true },
        type: { type: String, required: true },
        destination: { type: String, enum: ['lifecycle'], required: true },
        data: { type: Schema.Types.Mixed, required: true },
        attempts: { type: Number, default: 0, required: true },
        leaseUntil: { type: Date },
        publishedAt: { type: Date }
    },
    { timestamps: true, collection: 'order_outbox' }
);

orderOutboxSchema.index({ publishedAt: 1, leaseUntil: 1, createdAt: 1 });
orderOutboxSchema.index(
    { publishedAt: 1 },
    { expireAfterSeconds: 7 * 24 * 60 * 60 }
);

export default mongoose.models.OrderOutbox ??
    mongoose.model<IOrderOutboxEvent>('OrderOutbox', orderOutboxSchema);
