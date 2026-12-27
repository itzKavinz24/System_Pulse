
import api from "./api";

// Fetch all incidents belonging to a user
export const getIncidents = async (userId) => {
    const response = await api.get("/incidents", {
        params: {
            user_id: userId
        }
    });

    return response.data.data;
};

// Acknowledge an incident
export const acknowledgeIncident = async (incidentId, userId) => {
    const response = await api.patch(
        `/incidents/${incidentId}/acknowledge`,
        {
            user_id: userId
        }
    );

    return response.data.data;
};

// Resolve an incident
export const resolveIncident = async (incidentId, userId) => {
    const response = await api.patch(
        `/incidents/${incidentId}/resolve`,
        {
            user_id: userId
        }
    );

    return response.data.data;
};
