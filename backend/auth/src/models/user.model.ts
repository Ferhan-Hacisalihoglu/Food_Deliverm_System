import mongoose, { Schema, Document, model } from 'mongoose';

export interface IUser extends Document {
    email: string;
    passwordHash: string;
    role?: mongoose.Types.ObjectId;
    name?: string;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
    isBanned: boolean;
    createdAt: Date;
    updatedAt: Date;
    tokenVersion: number;
}

const userSchema = new Schema<IUser>(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            required: true
        },
        role: {
            type: Schema.Types.ObjectId,
            ref: 'Role'
        },
        name: {
            type: String
        },
        resetPasswordToken: {
            type: String,
            default: undefined,
        },
        resetPasswordExpires: {
            type: Date,
            default: undefined,
        },
        tokenVersion: {
            type: Number,
            default: 0,
            min: 0,
            max: 255,
            validate: {
                validator: (value: number) => Number.isInteger(value) && value >= 0 && value <= 255,
                message: 'tokenVersion must be an integer between 0 and 255'
            }
        },
        isBanned: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

export const User = model<IUser>('User', userSchema);