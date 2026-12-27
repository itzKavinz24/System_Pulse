
import express from "express";

import {
    registerService,
    fetchServices,
    updateServiceController,
    deleteServiceController
} from "../controllers/serviceController.js";

import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// All service routes require authentication
router.use(authenticateToken);

router.post("/", registerService);

router.get("/", fetchServices);

router.put("/:id", updateServiceController);

router.delete("/:id", deleteServiceController);

export default router;
