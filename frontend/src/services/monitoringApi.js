import api from "./api";

// Get latest monitoring results
export const getLatestServiceChecks = async (userId) => {
    const response = await api.get("/monitoring", {
        params: {
            user_id: userId
        }
    });

    return response.data.data;
};

// Trigger an immediate health check
export const runManualHealthCheck = async (serviceId) => {
    const response = await api.post(
        `/monitoring/${serviceId}/check`
    );

    return response.data.data;
};