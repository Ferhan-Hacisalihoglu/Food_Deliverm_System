import express from 'express';
import { uploadImage } from '../controllers/cloudinary.controller';
import requireAuth from '../middleware/requireAuth';

const router = express.Router();

router.post('/upload', requireAuth, uploadImage);

export default router;
