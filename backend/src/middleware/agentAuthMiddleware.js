
import pool from "../config/db.js";
import { createHash, timingSafeEqual } from "crypto";

export const authenticateAgent = async (req, res, next) => {
    try {
        // Read the agent-specific credential
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Agent ")) {
            return res.status(401).json({
                success: false,
                message: "Agent API key is required."
            });
        }

        const apiKey = authHeader.slice(6).trim();

        if (!apiKey || apiKey.length > 200) {
            return res.status(401).json({
                success: false,
                message: "Invalid agent API key."
            });
        }

        // Hash the supplied key
        const apiKeyHash = createHash("sha256")
            .update(apiKey)
            .digest("hex");

        // Find the matching registered agent
        const query = `
            SELECT id, service_id, status
            FROM agents
            WHERE api_key_hash = $1
        `;

        const result = await pool.query(query, [apiKeyHash]);

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid agent API key."
            });
        }

        // Attach agent information to request
        req.agent = result.rows[0];

        next();

    } catch (error) {
        console.error("Agent authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Agent authentication failed."
        });
    }
};
