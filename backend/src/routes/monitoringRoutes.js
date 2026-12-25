import express from "express";
import { runHealthCheck } from "../controllers/monitoringController.js";

const router = express.Router();

router.post("/:id/check", runHealthCheck);

export default router;