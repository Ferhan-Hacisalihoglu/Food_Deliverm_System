import { Request, Response } from 'express';
import { User } from '../../models/user.model';



export async function getMeHandler(req: Request, res: Response) {
    const authReq = req as any;
    const authUser = authReq.user;

    return res.json({
        user: authUser,
    });
}