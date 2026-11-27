import dotenv from 'dotenv';
import http from 'http';
import cloudinary from 'cloudinary';
import app from './app';

dotenv.config();

async function startServer(){
    const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET } = process.env;

    if (!CLOUD_NAME || !CLOUD_API_KEY || !CLOUD_API_SECRET) {
        throw new Error('Missing Cloudinary configuration in environment variables');
    }

    cloudinary.v2.config({
        cloud_name: CLOUD_NAME,
        api_key: CLOUD_API_KEY,
        api_secret: CLOUD_API_SECRET,
    });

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
