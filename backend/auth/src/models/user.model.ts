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