import express from "express";

import {
    runHealthCheck,
    fetchLatestServiceChecks
} from "../controllers/monitoringController.js";

const router = express.Router();

router.get("/", fetchLatestServiceChecks);
router.post("/:id/check", runHealthCheck);

export default router;