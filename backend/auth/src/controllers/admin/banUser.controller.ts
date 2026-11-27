import { Request, Response } from 'express';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { syncRestaurantBanStatus } from '../../services/restaurantBanStatus';

export async function banUserHandler(req: Request, res: Response) {
    try {
        const { email, isBanned } = req.params;

        if (typeof email !== 'string' || typeof isBanned !== 'string') {
            return res.status(400).json({ message: 'Email and ban status are required' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const banValue = isBanned.toLowerCase().trim();

        if (banValue !== 'true' && banValue !== 'false') {
            return res.status(400).json({ message: 'isBanned must be "true" or "false"' });
        }

        const isBannedBool = banValue === 'true';
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        const role = await Role.findById(user.role);

        if (role?.isSystem) {
            return res.status(403).json({ message: 'You cannot ban a user have system role' });
        }

        user.isBanned = isBannedBool;
        await user.save();

        try {
            await syncRestaurantBanStatus(
                user.id,
                isBannedBool,
                req.headers.authorization
            );
        } catch (error) {
            console.error('Ban status changed but restaurant synchronization failed', error);

            return res.status(503).json({
                message: 'Ban status changed but restaurant synchronization failed. Retry the request.'
            });
        }

        return res.json({ message: `User ${isBanned ? 'banned' : 'unbanned'} successfully` });
    } catch (error) {
        console.error(error);

        res.status(500).json({ message: 'Internal server error' });
    }
}
