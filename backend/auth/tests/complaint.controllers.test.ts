import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { Complaint } from '../src/models/complaint.model';
import { ComplaintOrder } from '../src/models/order.model';
import { createComplaintHandler } from '../src/controllers/complaint/createComplaint.controller';

vi.mock('../src/models/complaint.model', () => ({
    Complaint: {
        create: vi.fn(),
        find: vi.fn(),
        findById: vi.fn(),
        findByIdAndUpdate: vi.fn(),
    },
}));

vi.mock('../src/models/order.model', () => ({
    ComplaintOrder: {
        findOne: vi.fn(),
    },
}));

function createRequest(body: Record<string, unknown> = {}, user?: { id: string }) {
    return { body, user } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(ComplaintOrder.findOne).mockResolvedValue(null as never);
});

describe('complaint controllers', () => {
    it('creates a complaint for a past order of the current user', async () => {
        const orderId = '507f1f77bcf86cd799439011';
        const order = {
            _id: orderId,
            restaurantId: '507f1f77bcf86cd799439012',
            restaurantName: 'Ember & Olive',
            riderId: 'rider-7',
            status: 'delivered',
            createdAt: new Date(),
        };
        const complaint = { id: 'complaint-id' };
        vi.mocked(ComplaintOrder.findOne).mockResolvedValue(order as never);
        vi.mocked(Complaint.create).mockResolvedValue(complaint as never);
        const res = createResponse();

        await createComplaintHandler(createRequest({
            orderId,
            title: 'Late delivery',
            description: 'The order arrived very late.',
        }, { id: 'user-1' }), res);

        expect(ComplaintOrder.findOne).toHaveBeenCalledWith({
            _id: orderId,
            userId: 'user-1',
        });
        expect(Complaint.create).toHaveBeenCalledWith({
            title: 'Late delivery',
            description: 'The order arrived very late.',
            orderId,
            userId: 'user-1',
            restaurantId: order.restaurantId,
            restaurantName: order.restaurantName,
            riderId: 'rider-7',
        });
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ complaint });
    });

    it('requires a title and description', async () => {
        const res = createResponse();

        await createComplaintHandler(createRequest({
            orderId: '507f1f77bcf86cd799439011',
            title: '   ',
            description: 'Issue',
        }, { id: 'user-1' }), res);

        expect(Complaint.create).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('rejects complaints for orders that are not finished', async () => {
        vi.mocked(ComplaintOrder.findOne).mockResolvedValue({
            _id: '507f1f77bcf86cd799439011',
            restaurantId: '507f1f77bcf86cd799439012',
            restaurantName: 'Ember & Olive',
            riderId: 'rider-7',
            status: 'preparing',
            createdAt: new Date(),
        } as never);
        const res = createResponse();

        await createComplaintHandler(createRequest({
            orderId: '507f1f77bcf86cd799439011',
            title: 'Issue',
            description: 'Issue details',
        }, { id: 'user-1' }), res);

        expect(Complaint.create).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('rejects complaints for orders older than 14 days', async () => {
        vi.mocked(ComplaintOrder.findOne).mockResolvedValue({
            _id: '507f1f77bcf86cd799439011',
            restaurantId: '507f1f77bcf86cd799439012',
            restaurantName: 'Ember & Olive',
            riderId: 'rider-7',
            status: 'delivered',
            createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
        } as never);
        const res = createResponse();

        await createComplaintHandler(createRequest({
            orderId: '507f1f77bcf86cd799439011',
            title: 'Issue',
            description: 'Issue details',
        }, { id: 'user-1' }), res);

        expect(Complaint.create).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Complaints can only be submitted within 14 days of an order',
        });
    });

    it('does not expose orders of other users', async () => {
        const res = createResponse();

        await createComplaintHandler(createRequest({
            orderId: '507f1f77bcf86cd799439011',
            title: 'Issue',
            description: 'Issue details',
        }, { id: 'user-1' }), res);

        expect(Complaint.create).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(404);
    });
});
