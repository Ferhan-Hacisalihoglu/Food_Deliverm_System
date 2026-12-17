import { Request, Response } from 'express';
import { Complaint } from '../../models/complaint.model';
import { buildComplaintDetails } from '../../services/complaintDetails';

export async function getArchivedComplaintsHandler(_req: Request, res: Response) {
    try {
        const complaints = await Complaint.find({ isArchived: true }).sort({ createdAt: -1 });
        const result = await Promise.all(complaints.map(buildComplaintDetails));

        return res.status(200).json({ complaints: result });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
