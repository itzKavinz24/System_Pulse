
import api from "./api";

// Retrieve services belonging to the authenticated user
export const getServices = async () => {
    const response = await api.get("/services");
    return response.data.data;
};

// Register a new service
export const createService = async (serviceData) => {
    const response = await api.post("/services", serviceData);
    return response.data.data;
};

// Update an existing service
export const updateService = async (serviceId, serviceData) => {
    const response = await api.put(
        `/services/${serviceId}`,
        serviceData
    );

    return response.data.data;
};

// Delete an existing service
export const deleteService = async (serviceId) => {
    const response = await api.delete(`/services/${serviceId}`);
    return response.data.data;
};
