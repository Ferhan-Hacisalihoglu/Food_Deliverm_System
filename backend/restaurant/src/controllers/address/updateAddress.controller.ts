import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import Address from '../../models/address.model';
import { parseLocation, parseMobile } from './address.validation';

export async function updateAddress(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: 'Invalid address id' });
        }

        const updates: {
            mobile?: number;
            formatAddress?: string;
            location?: { type: 'Point'; coordinates: [number, number] };
        } = {};
        const body = req.body as Record<string, unknown> | undefined;

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            return res.status(400).json({ message: 'Address details are required' });
        }

        if (Object.prototype.hasOwnProperty.call(body, 'mobile')) {
            const mobile = parseMobile(body.mobile);

            if (mobile === null) {
                return res.status(400).json({ message: 'A valid mobile number is required' });
            }

            updates.mobile = mobile;
        }

        if (Object.prototype.hasOwnProperty.call(body, 'formatAddress')) {
            if (typeof body.formatAddress !== 'string' || !body.formatAddress.trim()) {
                return res.status(400).json({ message: 'A valid address is required' });
            }

            updates.formatAddress = body.formatAddress.trim();
        }

        if (Object.prototype.hasOwnProperty.call(body, 'location')) {
            const location = parseLocation(body.location);

            if (!location) {
                return res.status(400).json({ message: 'A valid location is required' });
            }

            updates.location = location;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: 'At least one address field is required' });
        }

        const address = await Address.findOneAndUpdate(
            { _id: id, userId: req.user.id },
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        return res.status(200).json({
            message: 'Address updated successfully',
            address
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}