import { connectDB } from './config/db';
import dotenv from 'dotenv';
import http from 'http';
import app from './app';
import { connectRabbitMq } from './config/rabbitmq';
import { consumePaymentEvents } from './consumers/payment.consumer';
import { consumeRiderOrderEvents } from './consumers/order.consumer';

dotenv.config();

async function connectMessaging() {
    try {
        await connectRabbitMq();
        await consumePaymentEvents();
        await consumeRiderOrderEvents();
    } catch (error) {
        console.error('RabbitMQ connection failed. Retrying in 5 seconds...', error instanceof Error ? error.message : error);
        setTimeout(() => void connectMessaging(), 5000);
    }
}

async function startServer(){
    await connectDB();
    void connectMessaging();

    const server = http.createServer(app);

    const port = process.env.PORT;

    server.listen(port, () => {
        console.log(`Restaurant service is now listing to port ${port}`);
    })
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})