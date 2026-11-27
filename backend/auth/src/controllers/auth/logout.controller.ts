import { Request, Response } from 'express';

export async function logoutHandler(req: Request, res: Response) {
    res.clearCookie('refreshToken', { path: '/' });

    return res.status(200).json({ message: 'Logged out' });
}
