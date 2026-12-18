import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { User } from '../src/models/user.model';
import { Role } from '../src/models/role.model';
import { banUserHandler } from '../src/controllers/admin/banUser.controller';
import { getUsersHandler } from '../src/controllers/admin/getUsers.controller';
import { syncRestaurantBanStatus } from '../src/services/restaurantBanStatus';
import { deleteAllUserSessions } from '../src/lib/session';

vi.mock('../src/models/user.model', () => ({
    User: {
        find: vi.fn(),
        findOne: vi.fn(),
        findByIdAndUpdate: vi.fn()
    }
}));

vi.mock('../src/models/role.model', () => ({
    Role: {
        find: vi.fn(),
        findById: vi.fn()
    }
}));

vi.mock('../src/services/restaurantBanStatus', () => ({
    syncRestaurantBanStatus: vi.fn()
}));

vi.mock('../src/lib/session', () => ({
    deleteAllUserSessions: vi.fn()
}));

function createRequest(values: Record<string, unknown> = {}) {
    return { params: {}, ...values } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
    } as unknown as Response;
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(User.findOne).mockResolvedValue(null as never);
    vi.mocked(User.findByIdAndUpdate).mockResolvedValue({ tokenVersion: 1 } as never);
    vi.mocked(Role.find).mockResolvedValue([] as never);
    vi.mocked(Role.findById).mockResolvedValue(null as never);
    vi.mocked(deleteAllUserSessions).mockResolvedValue(undefined);
});

describe('admin controllers', () => {
    it('returns users sorted newest first with the public admin fields', async () => {
        const users = [{
            _id: 'user-id',
            email: 'person@example.com',
            role: 'role-id',
            isBanned: false,
            createdAt: new Date('2026-01-01')
        }];
        const sort = vi.fn().mockResolvedValue(users);
        vi.mocked(User.find).mockReturnValue({ sort } as never);
        vi.mocked(Role.find).mockResolvedValue([
            { id: 'role-id', name: 'user', permissions: ['user'] }
        ] as never);
        const res = createResponse();

        await getUsersHandler(createRequest(), res);

        expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
        expect(res.json).toHaveBeenCalledWith({
            users: [{
                id: 'user-id',
                email: 'person@example.com',
                role: 'role-id',
                roleName: 'user',
                permissions: ['user'],
                isBanned: false,
                createdAt: users[0].createdAt
            }]
        });
    });

    it('updates ban status for a non-system account', async () => {
        const user = {
            id: 'user-id',
            role: 'role-id',
            isBanned: false,
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(User.findOne).mockResolvedValue(user as never);
        vi.mocked(Role.findById).mockResolvedValue({ permissions: ['seller'] } as never);
        const res = createResponse();

        await banUserHandler(createRequest({
            params: { email: 'Person@Example.com', isBanned: 'true' },
            headers: { authorization: 'Bearer admin-token' }
        }), res);

        expect(User.findOne).toHaveBeenCalledWith({ email: 'person@example.com' });
        expect(user.isBanned).toBe(true);
        expect(user.save).toHaveBeenCalled();
        expect(deleteAllUserSessions).toHaveBeenCalledWith('user-id');
        expect(syncRestaurantBanStatus).toHaveBeenCalledWith(
            'user-id',
            true,
            'Bearer admin-token'
        );
        expect(res.json).toHaveBeenCalledWith({ message: 'User banned successfully' });
    });

    it('prevents banning admin accounts', async () => {
        const user = {
            role: 'role-id',
            isBanned: false,
            save: vi.fn()
        };
        vi.mocked(User.findOne).mockResolvedValue(user as never);
        vi.mocked(Role.findById).mockResolvedValue({ permissions: ['admin', 'role'] } as never);
        const res = createResponse();

        await banUserHandler(createRequest({
            params: { email: 'person@example.com', isBanned: 'true' }
        }), res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(user.save).not.toHaveBeenCalled();
    });
});
