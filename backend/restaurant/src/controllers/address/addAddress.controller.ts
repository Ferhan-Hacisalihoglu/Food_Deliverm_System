import { Request, Response } from 'express';
import Address from '../../models/address.model';
import { parseLocation, parseMobile } from './address.validation';

export async function addAddress(req: Request, res: Response) {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const body = req.body as Record<string, unknown> | undefined;

        if (!body || typeof body !== 'object' || Array.isArray(body)) {
            return res.status(400).json({ message: 'Address details are required' });
        }

        const mobile = parseMobile(body.mobile);
        const formatAddress = body.formatAddress;
        const location = parseLocation(body.location);

        if (mobile === null) {
            return res.status(400).json({ message: 'A valid mobile number is required' });
        }

        if (typeof formatAddress !== 'string' || !formatAddress.trim()) {
            return res.status(400).json({ message: 'A valid address is required' });
        }

        if (!location) {
            return res.status(400).json({ message: 'A valid location is required' });
        }

        const address = await Address.create({
            userId: req.user.id,
            mobile,
            formatAddress: formatAddress.trim(),
            location
        });

        return res.status(201).json({
            message: 'Address created successfully',
            address
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}