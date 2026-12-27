import api from "./api";

export const getServiceAvailability = async (serviceId, hours = 24) => {
    const response = await api.get(
        `/monitoring/${serviceId}/availability`,
        {
            params: { hours }
        }
    );

    return response.data.data;
};