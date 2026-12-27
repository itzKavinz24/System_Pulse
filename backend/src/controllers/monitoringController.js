
import pool from "../config/db.js";

import {
    checkService,
    getLatestServiceChecks,
    getServiceCheckHistory,
    getServiceAvailability
} from "../services/monitoringService.js";


// RUN MANUAL HEALTH CHECK
export const runHealthCheck = async (req, res) => {
    try {
        const { id } = req.params;

        // Get authenticated user's ID from JWT
        const user_id = req.user.id;

        // Verify service belongs to authenticated user
        const result = await pool.query(
            `SELECT *
             FROM services
             WHERE id = $1
               AND user_id = $2
               AND is_active = TRUE`,
            [id, user_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Active service not found."
            });
        }

        const service = result.rows[0];

        const check = await checkService(service);

        return res.status(200).json({
            success: true,
            message: "Health check completed.",
            data: check
        });

    } catch (error) {
        console.error("Health check error:", error);

        return res.status(500).json({
            success: false,
            message: "Health check failed."
        });
    }
};


// FETCH LATEST HEALTH CHECKS
export const fetchLatestServiceChecks = async (req, res) => {
    try {
        // Identify user from verified JWT
        const user_id = req.user.id;

        const checks = await getLatestServiceChecks(user_id);

        return res.status(200).json({
            success: true,
            count: checks.length,
            data: checks
        });

    } catch (error) {
        console.error("Fetching monitoring status failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch monitoring status."
        });
    }
};


// FETCH HISTORICAL HEALTH CHECKS
export const fetchServiceCheckHistory = async (req, res) => {
    try {
        const { id } = req.params;

        // Identify user from verified JWT
        const user_id = req.user.id;

        const history = await getServiceCheckHistory(id, user_id);

        return res.status(200).json({
            success: true,
            count: history.length,
            data: history
        });

    } catch (error) {
        console.error("Fetching service check history failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch service check history."
        });
    }
};


// FETCH SERVICE AVAILABILITY
export const fetchServiceAvailability = async (req, res) => {
    try {
        const { id } = req.params;
        const { hours = "24" } = req.query;

        // Identify user from verified JWT
        const user_id = req.user.id;

        const allowedPeriods = [24, 168, 720];
        const selectedHours = Number(hours);

        if (!allowedPeriods.includes(selectedHours)) {
            return res.status(400).json({
                success: false,
                message: "Invalid period. Use 24, 168 or 720 hours."
            });
        }

        const availability = await getServiceAvailability(
            id,
            user_id,
            selectedHours
        );

        if (!availability) {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }

        return res.status(200).json({
            success: true,
            data: availability
        });

    } catch (error) {
        console.error("Fetching service availability failed:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch service availability."
        });
    }
};
