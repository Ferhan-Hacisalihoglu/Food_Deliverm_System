import { Request, Response } from 'express';
import { Role } from '../../models/role.model';

export async function getRolesHandler(req: Request, res: Response) {
    try {
        const roles = await Role.find();

        return res.status(200).json({ roles });
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
