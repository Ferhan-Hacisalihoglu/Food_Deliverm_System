import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Address from '../../models/address.model';

export async function deleteAddress(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid address id' });
        }

        const address = await Address.findOneAndDelete({
            _id: id,
            userId: req.user.id
        });

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        return res.status(200).json({ message: 'Address deleted successfully' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}