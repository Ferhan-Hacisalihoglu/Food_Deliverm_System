import { User } from '../models/user.model';
import { ComplaintRestaurant } from '../models/restaurant.model';
import type { IComplaint } from '../models/complaint.model';

export interface ComplaintProfile {
    userId: string;
    email: string;
    isBanned: boolean;
}

export async function buildComplaintDetails(complaint: IComplaint) {
    const [customer, restaurant, rider] = await Promise.all([
        User.findById(complaint.userId),
        complaint.restaurantId
            ? ComplaintRestaurant.findById(complaint.restaurantId)
            : Promise.resolve(null),
        complaint.riderId ? User.findById(complaint.riderId) : Promise.resolve(null)
    ]);

    const seller = restaurant ? await User.findById(restaurant.ownerId) : null;

    const toProfile = (user: typeof customer): ComplaintProfile | null =>
        user
            ? {
                userId: user.id,
                email: user.email,
                isBanned: Boolean(user.isBanned)
            }
            : null;

    return {
        ...complaint.toObject(),
        customer: toProfile(customer),
        seller: toProfile(seller),
        rider: toProfile(rider)
    };
}
