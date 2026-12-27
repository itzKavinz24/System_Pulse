
import api from "./api";

// Fetch incidents belonging to the authenticated user
export const getIncidents = async () => {
    const response = await api.get("/incidents");
    return response.data.data;
};

// Acknowledge an incident
export const acknowledgeIncident = async (incidentId) => {
    const response = await api.patch(
        `/incidents/${incidentId}/acknowledge`
    );

    return response.data.data;
};

// Resolve an incident
export const resolveIncident = async (incidentId) => {
    const response = await api.patch(
        `/incidents/${incidentId}/resolve`
    );

    return response.data.data;
};
