
import pool from "../config/db.js";
import { performance } from "node:perf_hooks";

export const checkService = async (service) => {
    let status = "DOWN";
    let statusCode = null;
    let errorMessage = null;
    let responseTime = 0;

    // 1. Perform HTTP health check
    const startTime = performance.now();

    try {
        const response = await fetch(service.health_url, {
            method: "GET",
            signal: AbortSignal.timeout(
                service.timeout_seconds * 1000
            )
        });

        responseTime = Math.round(performance.now() - startTime);
        statusCode = response.status;

        if (response.ok) {
            status = "UP";
        } else {
            errorMessage = `HTTP ${response.status}`;
        }

    } catch (error) {
        responseTime = Math.round(performance.now() - startTime);
        errorMessage = error.message;
    }

    // 2. Save result and update incident state atomically
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock this service row to avoid concurrent counter updates
        const serviceResult = await client.query(
            `SELECT id, consecutive_failures, failure_threshold
             FROM services
             WHERE id = $1 AND is_active = TRUE
             FOR UPDATE`,
            [service.id]
        );

        if (serviceResult.rows.length === 0) {
            throw new Error("Service is no longer active");
        }

        const currentService = serviceResult.rows[0];

        // 3. Calculate consecutive failures
        const consecutiveFailures =
            status === "DOWN"
                ? currentService.consecutive_failures + 1
                : 0;

        // 4. Insert health-check result
        const checkResult = await client.query(
            `INSERT INTO service_checks
             (service_id, status, status_code, response_time_ms, error_message)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [
                service.id,
                status,
                statusCode,
                responseTime,
                errorMessage
            ]
        );

        // 5. Update service failure counter
        await client.query(
            `UPDATE services
             SET consecutive_failures = $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [consecutiveFailures, service.id]
        );

        // 6. Create or update incident after threshold is reached
        if (
            status === "DOWN" &&
            consecutiveFailures >= currentService.failure_threshold
        ) {
            await client.query(
                `INSERT INTO incidents (service_id, failure_count)
                 VALUES ($1, $2)
                 ON CONFLICT (service_id)
                 WHERE status IN ('OPEN', 'ACKNOWLEDGED')
                 DO UPDATE SET
                    failure_count = GREATEST(
                        incidents.failure_count,
                        EXCLUDED.failure_count
                    ),
                    updated_at = NOW()`,
                [service.id, consecutiveFailures]
            );
        }

        // 7. Resolve active incident when service recovers
        if (status === "UP") {
            await client.query(
                `UPDATE incidents
                 SET status = 'RESOLVED',
                     resolved_at = NOW(),
                     updated_at = NOW()
                 WHERE service_id = $1
                   AND status IN ('OPEN', 'ACKNOWLEDGED')`,
                [service.id]
            );
        }

        await client.query("COMMIT");

        return checkResult.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};
// Get the latest monitoring status of every service belonging to a user
export const getLatestServiceChecks = async (user_id) => {

    const query = `
        SELECT
            s.id AS service_id,
            s.name,
            s.is_active,
            latest.status,
            latest.status_code,
            latest.response_time_ms,
            latest.error_message,
            latest.checked_at

        FROM services s

        LEFT JOIN LATERAL (
            SELECT
                status,
                status_code,
                response_time_ms,
                error_message,
                checked_at
            FROM service_checks
            WHERE service_id = s.id
            ORDER BY checked_at DESC
            LIMIT 1
        ) latest ON TRUE

        WHERE s.user_id = $1

        ORDER BY s.created_at DESC
    `;

    const result = await pool.query(query, [user_id]);

    return result.rows;
};
