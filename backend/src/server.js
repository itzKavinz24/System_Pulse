import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import serviceRoutes from "./routes/serviceRoutes.js";
import monitoringRoutes from "./routes/monitoringRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
dotenv.config();

const app = express();
app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/services", serviceRoutes);
app.use("/api/monitoring", monitoringRoutes);
app.use("/api/health", healthRoutes);


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`SystemPulse running on port ${PORT}`);
});