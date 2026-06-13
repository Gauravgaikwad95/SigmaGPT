import express from "express";
import "dotenv/config";
import cors from "cors";
import mongoose from "mongoose";
import chatRoutes from "./routes/chat.js";

const app = express();

// Fixed: Uses the hosting service's dynamic port in production, falls back to 8080 locally
const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.json());
app.use(cors());

// API Routes
app.use("/api", chatRoutes);

// Database Connection Logic
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected with Database!");
    } catch (err) {
        console.error("Failed to connect with Db:", err.message);
        process.exit(1); // Terminates the process if connecting to the DB fails entirely
    }
};

// Initialize Database connection then start listening
connectDB().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running safely on port ${PORT}`);
    });
});