
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "node:http";

// Socket.IO
import { initializeSocket } from "./config/socket.js";

// Route imports
import authRoutes from "./routes/authRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import monitoringRoutes from "./routes/monitoringRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import agentRoutes from "./routes/agentRoutes.js";

import {
    startAgentHealthWorker
} from "./workers/agentHealthWorker.js";

import {
    startMonitoringWorker
} from "./workers/monitoringWorker.js";

dotenv.config();

const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/agents", agentRoutes);

// Create HTTP server
const httpServer = http.createServer(app);

// Initialize Socket.IO
initializeSocket(httpServer);

// Start server
const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
    console.log(`SystemPulse running on port ${PORT}`);
    console.log("Socket.IO server initialized.");

    // Start automatic monitoring workers
    startMonitoringWorker();
    startAgentHealthWorker();
});
