
import pool from "../config/db.js";

// Fetch all incidents belonging to a user
export const getIncidentsByUser = async (user_id) => {
    const result = await pool.query(
        `SELECT
            i.*,
            s.name AS service_name
         FROM incidents i
         JOIN services s ON i.service_id = s.id
         WHERE s.user_id = $1
         ORDER BY i.started_at DESC`,
        [user_id]
    );

    return result.rows;
};

// Acknowledge an OPEN incident
export const acknowledgeIncident = async (incident_id, user_id) => {
    const result = await pool.query(
        `UPDATE incidents i
         SET status = 'ACKNOWLEDGED',
             acknowledged_at = NOW(),
             updated_at = NOW()
         FROM services s
         WHERE i.service_id = s.id
           AND i.id = $1
           AND s.user_id = $2
           AND i.status = 'OPEN'
         RETURNING i.*`,
        [incident_id, user_id]
    );

    return result.rows[0];
};

// Manually resolve an active incident

export const resolveIncident = async (incident_id, user_id) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Resolve the active incident
        const result = await client.query(
            `UPDATE incidents i
             SET status = 'RESOLVED',
                 resolved_at = NOW(),
                 updated_at = NOW()
             FROM services s
             WHERE i.service_id = s.id
               AND i.id = $1
               AND s.user_id = $2
               AND i.status IN ('OPEN', 'ACKNOWLEDGED')
             RETURNING i.*`,
            [incident_id, user_id]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return undefined;
        }

        const incident = result.rows[0];

        // Reset the service failure counter
        await client.query(
            `UPDATE services
             SET consecutive_failures = 0,
                 updated_at = NOW()
             WHERE id = $1`,
            [incident.service_id]
        );

        await client.query("COMMIT");

        return incident;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};
