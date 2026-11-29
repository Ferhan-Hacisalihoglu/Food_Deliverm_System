import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Complaint } from '../../models/complaint.model';

export async function createComplaintHandler(req: Request, res: Response) {
    try {
        const { description, userId, resturantId } = req.body ?? {};

        if (typeof description !== 'string' || !description.trim()) {
            return res.status(400).json({ message: 'description is required' });
        }

        const hasUserTarget = userId !== undefined;
        const hasRestaurantTarget = resturantId !== undefined;

        if (hasUserTarget === hasRestaurantTarget) {
            return res.status(400).json({
                message: 'Provide exactly one of userId or resturantId',
            });
        }

        const targetId = hasUserTarget ? userId : resturantId;
        if (typeof targetId !== 'string' || !isValidObjectId(targetId)) {
            return res.status(400).json({
                message: `Valid ${hasUserTarget ? 'userId' : 'resturantId'} is required`,
            });
        }

        const complaint = await Complaint.create({
            description: description.trim(),
            ...(hasUserTarget ? { userId: targetId } : { resturantId: targetId }),
        });

        return res.status(201).json({ complaint });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}