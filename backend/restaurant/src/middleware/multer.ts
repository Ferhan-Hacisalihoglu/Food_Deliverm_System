import multer from 'multer';
import type { RequestHandler } from 'express';

const storage = multer.memoryStorage();

const acceptedMimeTypes = new Set([
    'image/gif',
    'image/jpeg',
    'image/png',
    'image/webp'
]);

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (_req, file, callback) => {
        if (!acceptedMimeTypes.has(file.mimetype)) {
            callback(new Error('Only GIF, JPEG, PNG, and WebP images are allowed'));
            return;
        }

        callback(null, true);
    }
}).single('file');

const uploadFile: RequestHandler = (req, res, next) => {
    upload(req, res, error => {
        if (!error) {
            return next();
        }

        if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'Image must be 5 MB or smaller' });
        }

        if (error instanceof multer.MulterError) {
            return res.status(400).json({ message: 'Invalid image upload' });
        }

        console.error('Image upload rejected', error);
        return res.status(400).json({
            message: error instanceof Error ? error.message : 'Invalid image upload'
        });
    });
};

export default uploadFile;