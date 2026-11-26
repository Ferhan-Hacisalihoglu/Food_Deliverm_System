import { connectDB } from './config/db';
import dotenv from 'dotenv';
import http from 'http';
import app from './app';

dotenv.config();

async function startServer(){
    await connectDB();

    const server = http.createServer(app);

    server.listen(process.env.PORT, () => {
        console.log(`Server is now listing to port ${process.env.PORT}`);
    })
}

startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1)
})