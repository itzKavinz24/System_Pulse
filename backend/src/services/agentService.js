
import pool from "../config/db.js";
import { randomBytes, createHash } from "crypto";

// Register a new monitoring agent
export const registerAgent = async (service_id, user_id) => {

    // Generate a secure, random API key
    const apiKey = "sp_agent_" + randomBytes(32).toString("hex");

    // Hash the key before storing it
    const apiKeyHash = createHash("sha256")
        .update(apiKey)
        .digest("hex");

    // Insert only if the service belongs to the authenticated user
    // and is active.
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

    // No matching service means it doesn't exist,
    // isn't owned by this user, or is inactive.
    if (result.rows.length === 0) {
        return null;
    }

    return {
        agent: result.rows[0],
        api_key: apiKey
    };
};

// Update agent heartbeat
export const updateAgentHeartbeat = async (agent_id) => {

    const query = `
        UPDATE agents
        SET
            status = 'CONNECTED',
            last_heartbeat = NOW(),
            updated_at = NOW()
        WHERE id = $1
        RETURNING
            id,
            service_id,
            status,
            last_heartbeat
    `;

    const result = await pool.query(query, [agent_id]);

    return result.rows[0];
};

// Store agent runtime metrics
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

    return result.rows[0];
};
 