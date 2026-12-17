import { connectDB } from './config/db';
import dotenv from 'dotenv';
import http from 'http';
import app from './app';
import { connectRedis } from './config/redis';

dotenv.config();

async function startServer(){
    await connectDB();
    await connectRedis();

    const server = http.createServer(app);

    const port = process.env.PORT;

    server.listen(port, () => {
        console.log(`Auth service is now listing to port ${port}`);
    })
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})