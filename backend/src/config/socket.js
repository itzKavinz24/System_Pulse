import { Server } from "socket.io";
import {
    authenticateSocket
} from "../middleware/socketAuthMiddleware.js";

let io;

export const initializeSocket = (httpServer) => {

    io = new Server(httpServer, {
        cors: {
            origin: "http://localhost:5173",
            methods: ["GET", "POST"]
        }
    });

    // Authenticate incoming socket connections
    io.use(authenticateSocket);

    io.on("connection", (socket) => {

        const userId = socket.user.id;

        // Create a private room for this user
        socket.join(`user:${userId}`);

        console.log(
            `Authenticated client connected: ${socket.id}, User: ${userId}`
        );

        socket.on("disconnect", (reason) => {
            console.log(
                `Client disconnected: ${socket.id}, Reason: ${reason}`
            );
        });

    });

    return io;
};

export const getIO = () => {

    if (!io) {
        throw new Error("Socket.IO has not been initialized.");
    }

    return io;
};