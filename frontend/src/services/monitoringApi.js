
import api from "./api";

// Get latest monitoring results
export const getLatestServiceChecks = async () => {
    const response = await api.get("/monitoring");
    return response.data.data;
};

// Trigger an immediate health check
export const runManualHealthCheck = async (serviceId) => {
    const response = await api.post(
        `/monitoring/${serviceId}/check`
    );

    return response.data.data;
};
