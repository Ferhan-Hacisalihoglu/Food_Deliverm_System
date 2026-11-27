import { Request, Response } from 'express';

export async function getMeHandler(req: Request, res: Response) {
    const authReq = req as any;
    const authUser = authReq.user;

    return res.json({
        user: authUser,
    });
}
