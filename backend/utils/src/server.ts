import dotenv from 'dotenv';
import http from 'http';
import cloudinary from 'cloudinary';
import app from './app';
import { connectRabbitMq } from './config/rabbitmq';

dotenv.config();

async function startServer(){
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const cloudApiKey = process.env.CLOUDINARY_API_KEY;
    const cloudApiSecret = process.env.CLOUDINARY_API_SECRET;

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

    const port = Number(process.env.PORT) || 5002;

    server.listen(port, () => {
        console.log(`Utils service is listening on port ${port}`);
    });
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})
