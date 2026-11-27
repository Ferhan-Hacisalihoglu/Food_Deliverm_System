import { Schema, model } from 'mongoose';

export interface RestaurantLocation {
    type: 'Point';
    coordinates: [number, number];
    formattedAddress?: string;
}

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                role?: string;
                permissions?: string[];
            };
        }
    }
}

const schema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    description: String,
    image: {
        type: String,
        required: true,
    },
    ownerId: {
        type: String,
        required: true,
    },
    phone: {
        type: Number,
        required: true,
    },
    isVerified: {
        type: Boolean,
        required: true,
    },
    isBanned: {
        type: Boolean,
        default: false,
    },
    autoLocation: {
        type: {
            type: String,
            enum: ["Point"],
            required: true,
        },
        coordinates: {
            type: [Number],
            required: true,
        },
        formattedAddress: {
            type: String,
        }
    },
    isOpen: {
        type: Boolean,
        default: true,
    }
},
    {
        timestamps: true,
    }
);

schema.index({ autoLocation: '2dsphere' });

export const Restaurant = model('Restaurant', schema);