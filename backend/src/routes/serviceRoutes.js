import express from "express";

import {
    registerService,
    fetchServices
} from "../controllers/serviceController.js";

const router = express.Router();

// Register a new service
router.post("/", registerService);

// Retrieve all services belonging to a user
router.get("/", fetchServices);

export default router;