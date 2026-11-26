import { Request, Response } from 'express';
import { User } from '../../models/user.model';
import { Role } from '../../models/role.model';


export async function getUsersHandler(req: Request, res: Response) {
    try {
         const user = await User.find(
                {},
                {
                    email: 1,
                    role: 1,
                    createdAt: 1,
                }
            ).sort({ createdAt: -1 });
    
            const result = user.map((user) => ({
                id: user._id,
                email: user.email,
                role: user.role,
                createdAt: user.createdAt,
            }));
    
            return res.json({users: result});
    } catch (error) {
        console.error(error);

        res.status(500).json({ message: 'Internal server error' });
    }
}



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

        return res.json({ message: `User ${isBanned ? 'banned' : 'unbanned'} successfully` });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }

}