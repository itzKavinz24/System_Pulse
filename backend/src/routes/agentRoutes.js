
import express from "express";

import {
    registerAgentController,
    receiveHeartbeat,
    receiveAgentMetrics
} from "../controllers/agentController.js";

import {
    authenticateToken
} from "../middleware/authMiddleware.js";

import {
    authenticateAgent
} from "../middleware/agentAuthMiddleware.js";

const router = express.Router();

// Developer registers an agent using JWT
router.post(
    "/register",
    authenticateToken,
    registerAgentController
);

// Agent sends heartbeat using API key
router.post(
    "/heartbeat",
    authenticateAgent,
    receiveHeartbeat
);

// Agent sends CPU and memory metrics using API key
router.post(
    "/metrics",
    authenticateAgent,
    receiveAgentMetrics
);

export default router;
