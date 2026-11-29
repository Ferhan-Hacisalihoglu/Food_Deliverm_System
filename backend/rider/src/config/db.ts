import mongoose from "mongoose";

export async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI!)

        console.log(`Mongodb connecting is successful established`);
    } catch (error) {
        console.error(`Mongodb connection error!`);
        process.exit(1);
    }
}