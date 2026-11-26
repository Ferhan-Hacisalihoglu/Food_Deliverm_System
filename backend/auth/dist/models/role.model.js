"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = exports.SYSTEM_PERMISSIONS = void 0;
const mongoose_1 = require("mongoose");
exports.SYSTEM_PERMISSIONS = ['role', 'admin'];
const roleSchema = new mongoose_1.Schema({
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
        enum: exports.SYSTEM_PERMISSIONS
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
}, {
    timestamps: true
});
exports.Role = (0, mongoose_1.model)('Role', roleSchema);
