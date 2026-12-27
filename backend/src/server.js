
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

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

// Monitoring worker
import { startMonitoringWorker } from "./workers/monitoringWorker.js";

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

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`SystemPulse running on port ${PORT}`);

    // Start automatic monitoring worker
    startMonitoringWorker();
    startAgentHealthWorker();

});
