import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import { Role } from '../src/models/role.model';
import { User } from '../src/models/user.model';
import { addRoleHandler } from '../src/controllers/role/addRole.controller';
import { getRolesHandler } from '../src/controllers/role/getRoles.controller';
import { removeRoleHandler } from '../src/controllers/role/removeRole.controller';
import { selectRoleHandler } from '../src/controllers/role/selectRole.controller';
import { updateRoleHandler } from '../src/controllers/role/updateRole.controller';
import requireRole from '../src/middleware/requireRole';

vi.mock('../src/models/role.model', () => ({
    Role: {
        find: vi.fn(),
        findOne: vi.fn(),
        findById: vi.fn(),
        findByIdAndDelete: vi.fn(),
        create: vi.fn()
    },
    SYSTEM_PERMISSIONS: ['role', 'admin', 'seller', 'user', 'rider']
}));

vi.mock('../src/models/user.model', () => ({
    User: {
        findOne: vi.fn(),
        findById: vi.fn(),
        updateMany: vi.fn()
    }
}));

function createRequest(values: Record<string, unknown> = {}) {
    return { body: {}, ...values } as unknown as Request;
}

function createResponse() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
    } as unknown as Response;
}

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(Role.find).mockResolvedValue([] as never);
    vi.mocked(Role.findOne).mockResolvedValue(null as never);
    vi.mocked(Role.findById).mockResolvedValue(null as never);
    vi.mocked(Role.findByIdAndDelete).mockResolvedValue(null as never);
    vi.mocked(Role.create).mockResolvedValue(null as never);
    vi.mocked(User.findOne).mockResolvedValue(null as never);
    vi.mocked(User.findById).mockResolvedValue(null as never);
    vi.mocked(User.updateMany).mockResolvedValue({} as never);
});

describe('role controllers', () => {
    it('creates a normalized role with allowed permissions', async () => {
        const role = { name: 'manager', permissions: ['admin'] };
        vi.mocked(Role.create).mockResolvedValue(role as never);
        const res = createResponse();

        await addRoleHandler(createRequest({
            body: { name: ' Manager ', permissions: ['admin'] }
        }), res);

        expect(Role.findOne).toHaveBeenCalledWith({ name: 'manager' });
        expect(Role.create).toHaveBeenCalledWith({
            name: 'manager',
            description: undefined,
            permissions: ['admin'],
            isSystem: false
        });
        expect(res.status).toHaveBeenCalledWith(201);
    });

    it('rejects permissions outside the supported set', async () => {
        const res = createResponse();

        await addRoleHandler(createRequest({
            body: { name: 'manager', permissions: ['unknown'] }
        }), res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Role.create).not.toHaveBeenCalled();
    });

    it('assigns a non-privileged role to the authenticated user', async () => {
        const roleId = '64b64c23fd4d8c84a8f410a1';
        const role = { _id: roleId, permissions: ['seller'] };
        const user: {
            email: string;
            role: string | undefined;
            save: ReturnType<typeof vi.fn>;
        } = {
            email: 'person@example.com',
            role: undefined,
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(Role.findById).mockResolvedValue(role as never);
        vi.mocked(User.findById).mockResolvedValue(user as never);
        const res = createResponse();

        await selectRoleHandler(createRequest({
            body: { email: 'someone-else@example.com', roleId },
            user: { id: 'authenticated-user-id', permissions: ['user'] }
        }), res);

        expect(User.findById).toHaveBeenCalledWith('authenticated-user-id');
        expect(User.findOne).not.toHaveBeenCalled();
        expect(user.role).toBe(roleId);
        expect(user.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('allows any authenticated user to select a privileged role', async () => {
        const roleId = '64b64c23fd4d8c84a8f410a1';
        const user: {
            email: string;
            role: string | undefined;
            save: ReturnType<typeof vi.fn>;
        } = {
            email: 'person@example.com',
            role: undefined,
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(Role.findById).mockResolvedValue({
            _id: roleId,
            permissions: ['admin']
        } as never);
        vi.mocked(User.findById).mockResolvedValue(user as never);
        const res = createResponse();

        await selectRoleHandler(createRequest({
            body: { roleId },
            user: { id: 'authenticated-user-id', permissions: ['user'] }
        }), res);

        expect(user.role).toBe(roleId);
        expect(user.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('updates a non-system role', async () => {
        const role: {
            name: string;
            description?: string;
            isSystem: boolean;
            save: ReturnType<typeof vi.fn>;
        } = {
            name: 'old-name',
            isSystem: false,
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(Role.findById).mockResolvedValue(role as never);
        const res = createResponse();

        await updateRoleHandler(createRequest({
            body: { roleId: 'role-id', name: ' New-Name ', description: 'Updated' }
        }), res);

        expect(role.name).toBe('new-name');
        expect(role.description).toBe('Updated');
        expect(role.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('updates permissions of a system role without renaming it', async () => {
        const role: {
            name: string;
            description?: string;
            permissions?: string[];
            isSystem: boolean;
            save: ReturnType<typeof vi.fn>;
        } = {
            name: 'courier',
            description: 'Old',
            permissions: ['rider'],
            isSystem: true,
            save: vi.fn().mockResolvedValue(undefined)
        };
        vi.mocked(Role.findById).mockResolvedValue(role as never);
        const res = createResponse();

        await updateRoleHandler(createRequest({
            body: { roleId: 'role-id', description: 'Deliveries', permissions: ['rider', 'user'] }
        }), res);

        expect(role.permissions).toEqual(['rider', 'user']);
        expect(role.description).toBe('Deliveries');
        expect(role.save).toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects renaming a system role', async () => {
        const role = {
            name: 'seller',
            isSystem: true,
            save: vi.fn()
        };
        vi.mocked(Role.findById).mockResolvedValue(role as never);
        const res = createResponse();

        await updateRoleHandler(createRequest({
            body: { roleId: 'role-id', name: 'new-name' }
        }), res);

        expect(role.save).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(403);
    });

    it('keeps the admin permissions on the admin role', async () => {
        const role = {
            name: 'admin',
            isSystem: true,
            permissions: ['admin', 'role'],
            save: vi.fn()
        };
        vi.mocked(Role.findById).mockResolvedValue(role as never);
        const res = createResponse();

        await updateRoleHandler(createRequest({
            body: { roleId: 'role-id', permissions: ['user'] }
        }), res);

        expect(role.save).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('refuses to remove a system role', async () => {
        vi.mocked(Role.findById).mockResolvedValue({
            isSystem: true
        } as never);
        const res = createResponse();

        await removeRoleHandler(createRequest({ body: { roleId: 'system-role-id' } }), res);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(User.updateMany).not.toHaveBeenCalled();
        expect(Role.findByIdAndDelete).not.toHaveBeenCalled();
    });

    it('removes a non-system role and unassigns its users', async () => {
        vi.mocked(Role.findById).mockResolvedValue({
            isSystem: false
        } as never);
        const res = createResponse();

        await removeRoleHandler(createRequest({ body: { roleId: 'role-id' } }), res);

        expect(User.updateMany).toHaveBeenCalledWith(
            { role: 'role-id' },
            { $unset: { role: 1 } }
        );
        expect(Role.findByIdAndDelete).toHaveBeenCalledWith('role-id');
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns the role collection', async () => {
        const roles = [{ name: 'user' }, { name: 'admin' }];
        vi.mocked(Role.find).mockResolvedValue(roles as never);
        const res = createResponse();

        await getRolesHandler(createRequest(), res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ roles });
    });
});

describe('requireRole middleware', () => {
    it('allows users with the required permission', () => {
        const req = { user: { permissions: ['seller'] } } as unknown as Request;
        const res = createResponse();
        const next = vi.fn();

        requireRole('seller')(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
    });

    it('rejects users without the required permission', () => {
        const req = { user: { permissions: [] } } as unknown as Request;
        const res = createResponse();
        const next = vi.fn();

        requireRole('seller')(req, res, next);

        expect(res.status).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
});
