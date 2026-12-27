
import api from "./api";

// Fetch all registered agents
export const getAgents = async () => {
    const response = await api.get("/agents");
    return response.data.data;
};

// Fetch historical metrics for an agent
export const getAgentMetrics = async (agentId) => {
    const response = await api.get(
        `/agents/${agentId}/metrics`
    );

    return response.data.data;
};
