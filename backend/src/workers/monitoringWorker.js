import pool from "../config/db.js";
import { checkService } from "../services/monitoringService.js";

// Stores the next scheduled check time for each service
const nextRunAt = new Map();

const POLL_INTERVAL_MS = 1000;

let isStarted = false;

const pollServices = async () => {
    try {
        const result = await pool.query(`
            SELECT *
            FROM services
            WHERE is_active = TRUE
        `);

        const services = result.rows;

        // Track currently active service IDs
        const activeServiceIds = new Set(
            services.map(service => service.id)
        );

        for (const service of services) {

            const scheduledTime = nextRunAt.get(service.id);

            // Check immediately if new, otherwise check when due
            if (
                scheduledTime === undefined ||
                Date.now() >= scheduledTime
            ) {
                // Schedule its next check
                nextRunAt.set(
                    service.id,
                    Date.now() + service.interval_seconds * 1000
                );

                try {
                    console.log(`Checking ${service.name}...`);

                    const check = await checkService(service);

                    console.log(
                        `${service.name}: ${check.status}`
                    );
                } catch (error) {
                    console.error(
                        `Failed to check ${service.name}:`,
                        error.message
                    );
                }
            }
        }

        // Remove deleted or inactive services from scheduler
        for (const serviceId of nextRunAt.keys()) {
            if (!activeServiceIds.has(serviceId)) {
                nextRunAt.delete(serviceId);
            }
        }

    } catch (error) {
        console.error("Monitoring worker error:", error);
    } finally {
        // Schedule the next polling cycle only after this one finishes
        setTimeout(pollServices, POLL_INTERVAL_MS);
    }
};

export const startMonitoringWorker = () => {
    if (isStarted) return;

    isStarted = true;

    console.log("Monitoring worker started...");

    // Start the first polling cycle immediately
    pollServices();
};