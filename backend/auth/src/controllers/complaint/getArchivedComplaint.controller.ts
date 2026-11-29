import { Request, Response } from 'express';
import { Complaint } from '../../models/complaint.model';

export async function getArchivedComplaintsHandler(_req: Request, res: Response) {
    try {
        const complaints = await Complaint.find({ isArchived: true }).sort({ createdAt: -1 });

        return res.status(200).json({ complaints });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}