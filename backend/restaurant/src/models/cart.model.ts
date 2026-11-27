import mongoose, { Schema } from 'mongoose';

const schema = new Schema({
    userId: 
    { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    restaurantId: 
    { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    itemId: 
    { type: Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    quantity: 
    { type: Number, required: true, default: 1 },
}, { timestamps: true 
});

export default mongoose.model('Cart', schema);