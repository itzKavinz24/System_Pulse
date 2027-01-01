
import pool from "../config/db.js";
import { randomBytes, createHash } from "crypto";
import { getIO } from "../config/socket.js";

// Register a new monitoring agent
export const registerAgent = async (service_id, user_id) => {

    const apiKey = "sp_agent_" + randomBytes(32).toString("hex");

    const apiKeyHash = createHash("sha256")
        .update(apiKey)
        .digest("hex");

    const query = `
        INSERT INTO agents (
            service_id,
            api_key_hash
        )
        SELECT
            s.id,
            $3
        FROM services s
        WHERE
            s.id = $1
            AND s.user_id = $2
            AND s.is_active = TRUE
        RETURNING
            id,
            service_id,
            status,
            last_heartbeat,
            agent_version,
            created_at
    `;

    const values = [service_id, user_id, apiKeyHash];

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
        return null;
    }

    return {
        agent: result.rows[0],
        api_key: apiKey
    };
};


// Update agent heartbeat and version
export const updateAgentHeartbeat = async (
    agent_id,
    agent_version
) => {

    const query = `
        UPDATE agents
        SET
            status = 'CONNECTED',
            last_heartbeat = NOW(),
            agent_version = $2,
            updated_at = NOW()
        WHERE id = $1
        RETURNING
            id,
            service_id,
            status,
            last_heartbeat,
            agent_version
    `;

    const result = await pool.query(
        query,
        [agent_id, agent_version]
    );

    return result.rows[0];
};


// Store agent runtime metrics and emit real-time update
export const saveAgentMetrics = async (agent_id, metrics) => {

    const {
        cpu_usage_percent,
        memory_rss_bytes,
        heap_used_bytes,
        heap_total_bytes
    } = metrics;

    const query = `
        INSERT INTO agent_metrics (
            agent_id,
            cpu_usage_percent,
            memory_rss_bytes,
            heap_used_bytes,
            heap_total_bytes
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `;

    const values = [
        agent_id,
        cpu_usage_percent,
        memory_rss_bytes,
        heap_used_bytes,
        heap_total_bytes
    ];

    const result = await pool.query(query, values);

    const savedMetrics = result.rows[0];

    try {
        const io = getIO();

        const ownerResult = await pool.query(
            `
            SELECT s.user_id
            FROM agents a
            JOIN services s
                ON a.service_id = s.id
            WHERE a.id = $1
            `,
            [agent_id]
        );

        if (ownerResult.rows.length > 0) {

            const userId = ownerResult.rows[0].user_id;

            io.to(`user:${userId}`).emit(
                "agent_metrics_updated",
                savedMetrics
            );
        }

    } catch (error) {
        console.error(
            "Failed to emit agent metrics:",
            error.message
        );
    }

    return savedMetrics;
};


// Fetch all agents belonging to a user
export const getAgentsByUser = async (user_id) => {

    const query = `
        SELECT
            a.id,
            a.service_id,
            s.name AS service_name,
            a.status,
            a.last_heartbeat,
            a.agent_version,
            a.created_at
        FROM agents a
        JOIN services s
            ON a.service_id = s.id
        WHERE s.user_id = $1
        ORDER BY a.created_at DESC
    `;

    const result = await pool.query(query, [user_id]);

    return result.rows;
};


// Fetch historical metrics for an agent
export const getAgentMetrics = async (agent_id, user_id) => {

    const query = `
        SELECT
            m.id,
            m.agent_id,
            m.cpu_usage_percent,
            m.memory_rss_bytes,
            m.heap_used_bytes,
            m.heap_total_bytes,
            m.recorded_at
        FROM agent_metrics m
        JOIN agents a
            ON m.agent_id = a.id
        JOIN services s
            ON a.service_id = s.id
        WHERE
            a.id = $1
            AND s.user_id = $2
        ORDER BY m.recorded_at DESC
        LIMIT 100
    `;

    const result = await pool.query(
        query,
        [agent_id, user_id]
    );

    return result.rows;
};
