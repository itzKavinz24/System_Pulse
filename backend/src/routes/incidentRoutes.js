import express from "express";

import {
    fetchIncidents,
    acknowledgeIncidentController,
    resolveIncidentController
} from "../controllers/incidentController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Protect every incident endpoint
router.use(authenticateToken);

// Get all incidents belonging to authenticated user
router.get("/", fetchIncidents);

// Acknowledge an incident
router.patch("/:id/acknowledge", acknowledgeIncidentController);

// Manually resolve an incident
router.patch("/:id/resolve", resolveIncidentController);

export default router;