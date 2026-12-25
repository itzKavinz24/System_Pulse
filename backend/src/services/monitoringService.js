import pool from "../config/db.js";

export const checkService = async (service) => {

    const startTime = performance.now();

    let status = "DOWN";
    let status_code = null;
    let response_time_ms = null;
    let error_message = null;

    try {
        const response = await fetch(service.health_url, {
            method: "GET",
            signal: AbortSignal.timeout(
                service.timeout_seconds * 1000
            )
        });

        const endTime = performance.now();

        response_time_ms = Math.round(endTime - startTime);
        status_code = response.status;
        if (response.ok) {
            status = "UP";
        } else {
            status = "DOWN";
            error_message = `HTTP ${response.status}`;
        }

    } catch (error) {
        const endTime = performance.now();
        response_time_ms = Math.round(endTime - startTime);
        error_message = error.message;

    }

    const query = `
        INSERT INTO service_checks (
            service_id,
            status,
            status_code,
            response_time_ms,
            error_message
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `;

    const values = [
        service.id,
        status,
        status_code,
        response_time_ms,
        error_message
    ];
    const result = await pool.query(query, values);
    return result.rows[0];
};