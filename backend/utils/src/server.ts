import dotenv from 'dotenv';
import http from 'http';
import cloudinary from 'cloudinary';
import app from './app';
import { connectRabbitMq } from './config/rabbitmq.js';

dotenv.config();

async function startServer(){
    const cloudName = process.env.CLOUD_NAME ??
        process.env.CLOUDINARY_CLOUD_NAME ??
        process.env.CLAUDINARY_CLOUD_NAME;
    const cloudApiKey = process.env.CLOUD_API_KEY ??
        process.env.CLOUDINARY_API_KEY ??
        process.env.CLAUDINARY_API_KEY;
    const cloudApiSecret = process.env.CLOUD_API_SECRET ??
        process.env.CLOUDINARY_API_SECRET ??
        process.env.CLAUDINARY_API_SECRET;

    if (!cloudName || !cloudApiKey || !cloudApiSecret) {
        throw new Error('Missing Cloudinary configuration in environment variables');
    }

    cloudinary.v2.config({
        cloud_name: cloudName,
        api_key: cloudApiKey,
        api_secret: cloudApiSecret,
    });

    await connectRabbitMq();

    const server = http.createServer(app);

    server.on('error', (error) => {
        console.error('Error while starting the utils server:', error);
        process.exitCode = 1;
    });

    const port = process.env.PORT;

    server.listen(port, () => {
        console.log(`Utils service is listing to port ${port}`);
    });
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})
