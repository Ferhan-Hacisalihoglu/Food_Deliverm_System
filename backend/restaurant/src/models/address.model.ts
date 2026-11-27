import mongoose, { Schema } from 'mongoose';

const schema = new Schema({
    userId: { type: String, required: true },
    mobile: { type: Number, required: true },
    formatAddress: { type: String, required: true },
    location: {
        type: { type: String, enum: ['Point'], default: "Point" },
        coordinates: { type: [Number], required: true }
    },
}, { timestamps: true });

export default mongoose.model('Address', schema);