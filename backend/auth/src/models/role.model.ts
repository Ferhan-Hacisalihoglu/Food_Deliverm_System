import { Schema, model } from 'mongoose';

export const SYSTEM_PERMISSIONS = ['role', 'admin', 'seller', 'user', 'rider'] as const;

export type SystemPermission = typeof SYSTEM_PERMISSIONS[number];

const roleSchema = new Schema({
    name : {
        type : String,
        required : true,
        unique : true,
        lowercase : true,
        trim : true
    },
    description : {
        type : String,
        trim : true
    },
    permissions : {
        type : [String],
        default : [],
        enum : SYSTEM_PERMISSIONS
    },
    isSystem : {
        type : Boolean,
        default : false 
    },
    resetPasswordToken: {
      type: String,
      default: undefined,
    },
    resetPasswordExpires: {
      type: Date,
      default: undefined,
    }
},{
    timestamps : true
});

export const Role = model('Role', roleSchema);