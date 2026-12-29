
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

    // 2. Start database transaction
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Lock service row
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

        // 3. Get previous health status
        const previousCheckResult = await client.query(
            `SELECT status
             FROM service_checks
             WHERE service_id = $1
             ORDER BY checked_at DESC
             LIMIT 1`,
            [service.id]
        );

        const previousStatus =
            previousCheckResult.rows[0]?.status ?? null;

        // 4. Calculate consecutive failures
        const consecutiveFailures =
            status === "DOWN"
                ? currentService.consecutive_failures + 1
                : 0;

        // 5. Insert health-check result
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

        // 6. Update service failure counter
        await client.query(
            `UPDATE services
             SET consecutive_failures = $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [consecutiveFailures, service.id]
        );

        // 7. Create or update incident after threshold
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

        // 8. Resolve active incident when service recovers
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

        // Return both current and previous status
        return {
            ...checkResult.rows[0],
            previous_status: previousStatus
        };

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

export const getServiceCheckHistory = async (service_id, user_id) => {

    const result = await pool.query(
        `
        SELECT
            sc.id,
            sc.status,
            sc.status_code,
            sc.response_time_ms,
            sc.error_message,
            sc.checked_at
        FROM service_checks sc
        INNER JOIN services s
            ON sc.service_id = s.id
        WHERE s.id = $1
          AND s.user_id = $2
        ORDER BY sc.checked_at DESC
        LIMIT 100
        `,
        [service_id, user_id]
    );

    // Reverse the records so charts display oldest to newest
    return result.rows.reverse();
};


export const getServiceAvailability = async (
    service_id,
    user_id,
    hours
) => {

    const result = await pool.query(
        `
        SELECT
            s.id AS service_id,
            s.name AS service_name,

            COUNT(sc.id)::INTEGER AS total_checks,

            COUNT(sc.id) FILTER (
                WHERE sc.status = 'UP'
            )::INTEGER AS successful_checks,

            COUNT(sc.id) FILTER (
                WHERE sc.status = 'DOWN'
            )::INTEGER AS failed_checks

        FROM services s

        LEFT JOIN service_checks sc
            ON sc.service_id = s.id
            AND sc.checked_at >= NOW() - (
                $3::INTEGER * INTERVAL '1 hour'
            )

        WHERE s.id = $1
          AND s.user_id = $2

        GROUP BY s.id, s.name
        `,
        [service_id, user_id, hours]
    );

    if (result.rows.length === 0) {
        return null;
    }

    const data = result.rows[0];

    const totalChecks = Number(data.total_checks);
    const successfulChecks = Number(data.successful_checks);
    const failedChecks = Number(data.failed_checks);

    const uptimePercentage = totalChecks > 0
        ? (successfulChecks / totalChecks) * 100
        : 0;

    const downtimePercentage = totalChecks > 0
        ? (failedChecks / totalChecks) * 100
        : 0;

    return {
        service_id: data.service_id,
        service_name: data.service_name,
        period_hours: hours,
        total_checks: totalChecks,
        successful_checks: successfulChecks,
        failed_checks: failedChecks,
        uptime_percentage: Number(uptimePercentage.toFixed(2)),
        downtime_percentage: Number(downtimePercentage.toFixed(2))
    };
};


