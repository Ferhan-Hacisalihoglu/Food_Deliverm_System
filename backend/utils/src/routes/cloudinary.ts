import express from "express";
import cloudinary from "cloudinary";

const router = express.Router();

router.post("/upload", async (req, res) => {
    try {
        const { buffer } = req.body ?? {};

        if (
            typeof buffer !== 'string' ||
            !/^data:image\/(?:gif|jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(buffer)
        ) {
            return res.status(400).json({ message: 'A valid base64 image is required' });
        }

        const cloud = await cloudinary.v2.uploader.upload(buffer);
        return res.status(200).json({ message: 'Image uploaded successfully', data: cloud });
    } catch (error) {
        console.error('Cloudinary image upload failed', error);
        return res.status(502).json({ message: 'Image upload failed' });
    }
})

export default router;