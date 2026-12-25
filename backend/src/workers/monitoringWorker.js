import pool from "../config/db.js";
import { checkService } from "../services/monitoringService.js";

export const startMonitoringWorker = () => {

    console.log("Monitoring worker started...");

    setInterval(async () => {

        try {

            const result = await pool.query(`
                SELECT *
                FROM services
                WHERE is_active = TRUE
            `);

            const services = result.rows;

            for (const service of services) {

                console.log(`Checking ${service.name}...`);

                const check = await checkService(service);

                console.log(
                    `${service.name}: ${check.status}`
                );
            }

        } catch (error) {

            console.error("Monitoring worker error:", error);

        }

    }, 10000);

};