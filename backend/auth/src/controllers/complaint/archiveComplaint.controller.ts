import { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Complaint } from '../../models/complaint.model';

export async function archiveComplaintHandler(req: Request, res: Response) {
    try {
        const { complaintId } = req.params;

        if (!isValidObjectId(complaintId)) {
            return res.status(400).json({ message: 'Invalid complaintId' });
        }

        const complaint = await Complaint.findByIdAndUpdate(
            complaintId,
            { $set: { isArchived: true } },
            { new: true }
        );

        if (!complaint) {
            return res.status(404).json({ message: 'Complaint not found' });
        }

        return res.status(200).json({ message: 'Complaint archived successfully', complaint });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
