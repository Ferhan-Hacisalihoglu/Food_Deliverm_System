import mongoose, { Schema, Document, model } from 'mongoose';

export const SYSTEM_PERMISSIONS = [
    'role',
    'admin',
    'seller',
    'user',
    'rider'
] as const;

export type SystemPermission = typeof SYSTEM_PERMISSIONS[number];

export interface IRole extends Document {
    name: string;
    description?: string;
    permissions: SystemPermission[];
    isSystem: boolean;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
}

const roleSchema = new Schema<IRole>(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        description: {
            type: String,
            trim: true
        },
        permissions: {
            type: [String],
            default: [],
            enum: SYSTEM_PERMISSIONS
        },
        isSystem: {
            type: Boolean,
            default: false
        },
        resetPasswordToken: {
            type: String,
            default: undefined,
        },
        resetPasswordExpires: {
            type: Date,
            default: undefined,
        }
    },
    {
        timestamps: true
    }
);

export const Role = model<IRole>('Role', roleSchema);