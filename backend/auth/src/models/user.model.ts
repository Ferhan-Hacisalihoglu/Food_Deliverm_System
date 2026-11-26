import {Schema, model} from 'mongoose';

const userSchema = new Schema({
    email : {
        type : String,
        required : true,
        unique : true,
        lowercase : true,
        trim : true
    },
    passwordHash : {
        type: String,
        required : true
    },
    role : {
        type : Schema.Types.ObjectId,
        ref : 'Role'
    },
    name : {
        type : String
    },
    resetPasswordToken: {
      type: String,
      default: undefined,
    },
    resetPasswordExpires: {
      type: Date,
      default: undefined,
    },
    isBanned : {
        type : Boolean,
        default : false
    }
},{
    timestamps : true
});

export const User = model('User', userSchema);
