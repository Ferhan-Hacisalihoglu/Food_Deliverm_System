import { connectDB } from './config/db';
import dotenv from 'dotenv';
import http from 'http';
import app from './app';
import { connectRabbitMq } from './config/rabbitmq';

dotenv.config();

async function startServer(){
    await connectDB();
    await connectRabbitMq();

    const server = http.createServer(app);

    const port = process.env.PORT;

    server.listen(port, () => {
        console.log(`Rider service is now listening on port ${port}`);
    })
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})