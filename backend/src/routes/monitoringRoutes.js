
import express from "express";

import {
    runHealthCheck,
    fetchLatestServiceChecks,
    fetchServiceCheckHistory,
    fetchServiceAvailability
} from "../controllers/monitoringController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect every monitoring endpoint
router.use(authenticateToken);

router.get("/", fetchLatestServiceChecks);

router.get("/:id/history", fetchServiceCheckHistory);

router.get("/:id/availability", fetchServiceAvailability);

router.post("/:id/check", runHealthCheck);

export default router;
