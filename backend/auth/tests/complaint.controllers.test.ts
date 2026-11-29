import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { Complaint } from '../src/models/complaint.model';
import { createComplaintHandler } from '../src/controllers/complaint/createComplaint.controller';

vi.mock('../src/models/complaint.model', () => ({
    Complaint: {
        create: vi.fn(),
        find: vi.fn(),
        findById: vi.fn(),
    },
}));

function createRequest(body: Record<string, unknown> = {}) {
    return { body } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe('complaint controllers', () => {
    it('creates a complaint for exactly one valid user target', async () => {
        const complaint = { id: 'complaint-id' };
        vi.mocked(Complaint.create).mockResolvedValue(complaint as never);
        const res = createResponse();

        await createComplaintHandler(createRequest({
            description: 'Issue with this user',
            userId: '507f1f77bcf86cd799439011',
        }), res);

        expect(Complaint.create).toHaveBeenCalledWith({
            description: 'Issue with this user',
            userId: '507f1f77bcf86cd799439011',
        });
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ complaint });
    });

    it('rejects complaints with both user and restaurant targets', async () => {
        const res = createResponse();

        await createComplaintHandler(createRequest({
            description: 'Issue',
            userId: '507f1f77bcf86cd799439011',
            resturantId: '507f1f77bcf86cd799439012',
        }), res);

        expect(Complaint.create).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });
});
