import { Request, Response } from 'express';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';
import { syncRestaurantBanStatus } from '../../services/restaurantBanStatus';
import { advanceTokenVersion } from '../../lib/tokenVersion';
import { deleteAllUserSessions } from '../../lib/session';

const PROTECTED_PERMISSIONS = ['admin', 'role'];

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
            return res.status(404).json({ message: 'User not found' });
        }

        const role = user.role ? await Role.findById(user.role) : null;
        const canBeBanned = !role?.permissions?.some(permission =>
            PROTECTED_PERMISSIONS.includes(permission)
        );

        if (!canBeBanned) {
            return res.status(403).json({ message: 'Admin accounts cannot be banned' });
        }

        user.isBanned = isBannedBool;
        await user.save();
        await advanceTokenVersion(user.id);
        if (isBannedBool) {
            await deleteAllUserSessions(user.id);
        }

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

        return res.json({ message: `User ${isBannedBool ? 'banned' : 'unbanned'} successfully` });
    } catch (error) {
        console.error(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
