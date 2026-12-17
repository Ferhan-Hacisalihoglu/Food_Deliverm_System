import { Request, Response } from 'express';
import cloudinary from 'cloudinary';

const base64ImagePattern = /^data:image\/(?:gif|jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

export async function uploadImage(req: Request, res: Response) {
    try {
        const { buffer } = req.body ?? {};

        if (typeof buffer !== 'string' || !base64ImagePattern.test(buffer)) {
            return res.status(400).json({ message: 'A valid base64 image is required' });
        }

        const cloud = await cloudinary.v2.uploader.upload(buffer);
        return res.status(200).json({ message: 'Image uploaded successfully', data: cloud });
    } catch (error) {
        console.error('Cloudinary image upload failed', error);
        return res.status(502).json({ message: 'Image upload failed' });
    }
}
