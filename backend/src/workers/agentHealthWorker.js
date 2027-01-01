import pool from "../config/db.js";
import { getIO } from "../config/socket.js";

const HEARTBEAT_TIMEOUT_SECONDS = 90;
const CHECK_INTERVAL_MS = 15000;

export const startAgentHealthWorker = () => {

    console.log("Agent Health Worker started.");

    const checkAgentHealth = async () => {
        try {
            const query = `
                UPDATE agents a
                SET
                    status = 'DISCONNECTED',
                    updated_at = NOW()
                WHERE
                    a.status = 'CONNECTED'
                    AND a.last_heartbeat <
                        NOW() - ($1 * INTERVAL '1 second')
                RETURNING a.id, a.service_id;
            `;

            const result = await pool.query(query, [
                HEARTBEAT_TIMEOUT_SECONDS
            ]);

            if (result.rows.length > 0) {

                const io = getIO();

                for (const agent of result.rows) {

                    const ownerResult = await pool.query(
                        `
                        SELECT user_id
                        FROM services
                        WHERE id = $1
                        `,
                        [agent.service_id]
                    );

                    if (ownerResult.rows.length === 0) continue;

                    const userId = ownerResult.rows[0].user_id;

                    io.to(`user:${userId}`).emit(
                        "agent_status_changed",
                        {
                            agent_id: agent.id,
                            service_id: agent.service_id,
                            status: "DISCONNECTED"
                        }
                    );
                }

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

    checkAgentHealth();

    const intervalId = setInterval(
        checkAgentHealth,
        CHECK_INTERVAL_MS
    );

    return () => {
        clearInterval(intervalId);
        console.log("Agent Health Worker stopped.");
    };
};