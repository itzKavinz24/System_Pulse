import pool from "../config/db.js";
import { checkService } from "../services/monitoringService.js";
import { getLatestServiceChecks } from "../services/monitoringService.js";

export const runHealthCheck = async (req, res) => {
    try {
        const { id } = req.params;

        // Find registered service
        const result = await pool.query(
            `SELECT * FROM services WHERE id = $1 AND is_active = TRUE`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Active service not found"
            });
        }

        const service = result.rows[0];

        // Perform health check
        const check = await checkService(service);

        return res.status(200).json({
            success: true,
            message: "Health check completed",
            data: check
        });

    } catch (error) {
        console.error("Health check error:", error);

        return res.status(500).json({
            success: false,
            message: "Health check failed"
        });
    }
};
export const fetchLatestServiceChecks = async (req, res) => {
    try {
        const { user_id } = req.query;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id is required"
            });
        }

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
            message: "Unable to fetch monitoring status"
        });
    }
};