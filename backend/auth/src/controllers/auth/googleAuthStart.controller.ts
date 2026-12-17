import { Request, Response } from 'express';
import { getGoogleClient } from './auth.helpers';

export async function googleAuthStartHandler(req: Request, res: Response) {
    try {
        const client = getGoogleClient();
        const url = client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent',
            scope: ['openid', 'email', 'profile'],
            ...(req.query.frontend ? { state: 'frontend' } : {}),
        });

        return res.redirect(url);
    } catch (error) {
        console.log(error);

        return res.status(500).json({ message: 'Internal server error' });
    }
}
