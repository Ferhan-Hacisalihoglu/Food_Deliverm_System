import { connectDB } from './config/db';
import dotenv from 'dotenv';
import http from 'http';
import app from './app';
import { connectRabbitMq } from './config/rabbitmq';
import { connectRedis } from './config/redis';
import { forwardRiderOrderEvents } from './utils/orderQueueWorker';

dotenv.config();

async function connectMessaging() {
    try {
        await connectRedis();
        await connectRabbitMq();
        void forwardRiderOrderEvents();
    } catch (error) {
        console.error('Messaging connection failed. Retrying in 5 seconds...', error instanceof Error ? error.message : error);
        setTimeout(() => void connectMessaging(), 5000);
    }
}

async function startServer(){
    await connectDB();
    void connectMessaging();

    const server = http.createServer(app);

    const port = Number(process.env.PORT) || 5004;

    server.listen(port, () => {
        console.log(`Rider service is now listening on port ${port}`);
    })
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})