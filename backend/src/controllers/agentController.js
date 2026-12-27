import {
    registerAgent,
    updateAgentHeartbeat,
    saveAgentMetrics,
     getAgentsByUser,
    getAgentMetrics
} from "../services/agentService.js";


export const registerAgentController = async (req, res) => {
    try {
        const { service_id } = req.body;

        // Validate input
        if (!service_id) {
            return res.status(400).json({
                success: false,
                message: "Service ID is required."
            });
        }

        // Get user ID from verified JWT middleware
        const user_id = req.user.id;

        // Register agent
        const result = await registerAgent(service_id, user_id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Service not found, inactive, or not owned by you."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Agent registered successfully.",
            data: {
                agent: result.agent,
                api_key: result.api_key
            }
        });

    } catch (error) {
        console.error("Agent registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to register agent."
        });
    }
};
// Receive agent heartbeat
export const receiveHeartbeat = async (req, res) => {
    try {
        // Agent identity comes from authentication middleware
        const agent_id = req.agent.id;

        const result = await updateAgentHeartbeat(agent_id);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Agent not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Heartbeat received successfully.",
            data: result
        });

    } catch (error) {
        console.error("Heartbeat error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to process heartbeat."
        });
    }
};

export const receiveAgentMetrics = async (req, res) => {
    try {
        const {
            cpu_usage_percent,
            memory_rss_bytes,
            heap_used_bytes,
            heap_total_bytes
        } = req.body;

        // Validate that all metrics are present and numeric
        const metrics = [
            cpu_usage_percent,
            memory_rss_bytes,
            heap_used_bytes,
            heap_total_bytes
        ];

        if (
            metrics.some(
                value => value === undefined ||
                         value === null ||
                         typeof value !== "number" ||
                         !Number.isFinite(value)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "All metrics must be valid numbers."
            });
        }

        // CPU must be between 0 and 100
        if (cpu_usage_percent < 0 || cpu_usage_percent > 100) {
            return res.status(400).json({
                success: false,
                message: "CPU usage must be between 0 and 100."
            });
        }

        // Memory measurements must be non-negative integers
        const memoryValues = [
            memory_rss_bytes,
            heap_used_bytes,
            heap_total_bytes
        ];

        if (
            memoryValues.some(
                value => !Number.isSafeInteger(value) || value < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Memory values must be non-negative safe integers."
            });
        }

        // Used heap cannot exceed total heap
        if (heap_used_bytes > heap_total_bytes) {
            return res.status(400).json({
                success: false,
                message: "Heap used cannot exceed heap total."
            });
        }

        // Agent identity comes from authentication middleware
        const agent_id = req.agent.id;

        const result = await saveAgentMetrics(agent_id, {
            cpu_usage_percent,
            memory_rss_bytes,
            heap_used_bytes,
            heap_total_bytes
        });

        return res.status(201).json({
            success: true,
            message: "Agent metrics recorded successfully.",
            data: result
        });

    } catch (error) {
        console.error("Agent metrics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to record agent metrics."
        });
    }
};



export const getAgentsController = async (req, res) => {
    try {
        const user_id = req.user.id;

        const agents = await getAgentsByUser(user_id);

        return res.status(200).json({
            success: true,
            data: agents
        });

    } catch (error) {
        console.error("Fetch agents error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch agents."
        });
    }
};


export const getAgentMetricsController = async (req, res) => {
    try {
        const { agentId } = req.params;
        const user_id = req.user.id;

        const metrics = await getAgentMetrics(agentId, user_id);

        return res.status(200).json({
            success: true,
            data: metrics
        });

    } catch (error) {
        console.error("Fetch agent metrics error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch agent metrics."
        });
    }
};
