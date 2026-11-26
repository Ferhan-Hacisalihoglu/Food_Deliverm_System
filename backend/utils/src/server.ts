import dotenv from 'dotenv';
import http from 'http';
import cloudinary from 'cloudinary';
import app from './app';

dotenv.config();

const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET } = process.env;

if (!CLOUD_NAME || !CLOUD_API_KEY || !CLOUD_API_SECRET) {
    throw new Error('Missing Cloudinary configuration in environment variables');
}

cloudinary.v2.config({
    cloud_name: CLOUD_NAME,
    api_key: CLOUD_API_KEY,
    api_secret: CLOUD_API_SECRET,
});

const port = Number(process.env.PORT || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
}

const server = http.createServer(app);

server.on('error', (error) => {
    console.error('Error while starting the utils server:', error);
    process.exitCode = 1;
});

server.listen(port, () => {
    console.log(`Utils service is running on port ${port}`);
});
