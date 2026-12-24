import express from "express";

import {
    registerService,
    fetchServices,
    updateServiceController,
    deleteServiceController
} from "../controllers/serviceController.js";

const router = express.Router();

router.post("/", registerService);

router.get("/", fetchServices);

router.put("/:id", updateServiceController);

router.delete("/:id", deleteServiceController);

export default router;