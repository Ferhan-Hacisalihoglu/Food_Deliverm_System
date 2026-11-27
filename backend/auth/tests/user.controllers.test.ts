import { describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { getMeHandler } from '../src/controllers/user/getMe.controller';

function createResponse() {
    return {
        json: vi.fn().mockReturnThis()
    } as unknown as Response;
}

describe('user controllers', () => {
    it('returns the authenticated user attached by the auth middleware', async () => {
        const user = {
            id: 'user-id',
            email: 'person@example.com',
            role: 'role-id'
        };
        const req = { user } as unknown as Request;
        const res = createResponse();

        await getMeHandler(req, res);

        expect(res.json).toHaveBeenCalledWith({ user });
    });
});
