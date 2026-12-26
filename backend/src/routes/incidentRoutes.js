
import express from "express";

import {
    fetchIncidents,
    acknowledgeIncidentController,
    resolveIncidentController
} from "../controllers/incidentController.js";

const router = express.Router();

// Get all incidents
router.get("/", fetchIncidents);

// Acknowledge an incident
router.patch("/:id/acknowledge", acknowledgeIncidentController);

// Manually resolve an incident
router.patch("/:id/resolve", resolveIncidentController);

export default router;
