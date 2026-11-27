import { Request, Response } from 'express';
import Address from '../../models/address.model';

export async function getMyAddresses(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        if (req.params.id !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden' });
        }

        const addresses = await Address.find({ userId: req.user.id })
            .sort({ createdAt: -1 });

        return res.status(200).json({ addresses });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}