import {Schema, model} from 'mongoose';

const complaintSchema = new Schema({
    description : {
        type : String,
        required : true,
    },
    resturantId : {
        type : Schema.Types.ObjectId,
        ref : 'Restaurant'
    },
    userId : {
        type : Schema.Types.ObjectId,
        ref : 'User'
    },
    isArchived : {
        type : Boolean,
        default : false
    }
},{
    timestamps : true
});

export const Complaint = model('Complaint', complaintSchema);
