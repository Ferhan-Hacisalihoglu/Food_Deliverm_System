import express from 'express';
import { uploadImage } from '../controllers/cloudinary.controller';

const router = express.Router();

router.post('/upload', uploadImage);

export default router;
