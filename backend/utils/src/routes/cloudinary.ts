import express from 'express';
import cloudinary from 'cloudinary';

const router = express.Router();

router.post('/upload', async (req, res) => {
    try {
        const buffer = req.body?.buffer;

        if (typeof buffer !== 'string' || buffer.trim().length === 0) {
            return res.status(400).json({ message: 'A non-empty image buffer is required' });
        }

        const cloud = await cloudinary.v2.uploader.upload(buffer);
        return res.status(200).json({ message: 'Image uploaded successfully', data: cloud });
        
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Image upload failed';
        console.error(message);
        return res.status(500).json({ message });
    }
});

export default router;