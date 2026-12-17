import axios from 'axios';
import getBuffer from '../config/datauri';

interface UploadResponse {
    data?: { secure_url?: string };
}

export async function uploadImageToUtils(file: Express.Multer.File): Promise<string | null> {
    const serviceUrl = process.env.UTILS_SERVICE_URL;

    if (!serviceUrl) {
        console.error('UTILS_SERVICE_URL is not configured');
        return null;
    }

    const fileBuffer = getBuffer(file);

    if (!fileBuffer?.content) {
        console.error('Failed to create file buffer');
        return null;
    }

    try {
        const serviceBaseUrl = serviceUrl.replace(/\/+$/, '');
        const uploadUrl = serviceBaseUrl.endsWith('/api')
            ? `${serviceBaseUrl}/upload`
            : `${serviceBaseUrl}/api/upload`;
        const { data: uploadResponse } = await axios.post<UploadResponse>(
            uploadUrl,
            { buffer: fileBuffer.content },
            { timeout: 30_000 }
        );
        const uploadedImageUrl = uploadResponse.data?.secure_url;

        if (!uploadedImageUrl) {
            console.error('Image upload response did not include a URL');
            return null;
        }

        return uploadedImageUrl;
    } catch (error) {
        console.error('Image upload failed', error);
        return null;
    }
}
