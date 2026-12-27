
import api from "./api";

// Fetch service availability statistics
export const getServiceAvailability = async (
    serviceId,
    userId,
    hours = 24
) => {

    const response = await api.get(
        `/monitoring/${serviceId}/availability`,
        {
            params: {
                user_id: userId,
                hours
            }
        }
    );

    return response.data.data;
};
