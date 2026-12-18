import mongoose, { Document, Schema } from 'mongoose';

export interface IRiderOrderOutboxEvent extends Document {
    eventId: string;
    type: string;
    destination: 'lifecycle';
    data: Record<string, unknown>;
    attempts: number;
    leaseUntil?: Date;
    publishedAt?: Date;
}

const orderOutboxSchema = new Schema<IRiderOrderOutboxEvent>(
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
    mongoose.model<IRiderOrderOutboxEvent>('OrderOutbox', orderOutboxSchema);
