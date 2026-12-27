
import pool from "../config/db.js";

const HEARTBEAT_TIMEOUT_SECONDS = 90;
const CHECK_INTERVAL_MS = 15000;

export const startAgentHealthWorker = () => {

    console.log("Agent Health Worker started.");

    const checkAgentHealth = async () => {
        try {
            const query = `
                UPDATE agents
                SET
                    status = 'DISCONNECTED',
                    updated_at = NOW()
                WHERE
                    status = 'CONNECTED'
                    AND last_heartbeat <
                        NOW() - ($1 * INTERVAL '1 second')
                RETURNING id, service_id;
            `;

            const result = await pool.query(query, [
                HEARTBEAT_TIMEOUT_SECONDS
            ]);

            if (result.rows.length > 0) {
                console.log(
                    `${result.rows.length} agent(s) marked as DISCONNECTED.`
                );
            }

        } catch (error) {
            console.error(
                "Agent health check failed:",
                error.message
            );
        }
    };

    // Run immediately
    checkAgentHealth();

    // Repeat every 15 seconds
    const intervalId = setInterval(
        checkAgentHealth,
        CHECK_INTERVAL_MS
    );

    return () => {
        clearInterval(intervalId);
        console.log("Agent Health Worker stopped.");
    };
};
