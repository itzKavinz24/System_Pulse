
import api from "./api";

// Fetch historical health checks for a service
export const getServiceCheckHistory = async (serviceId, userId) => {

    const response = await api.get(
        `/monitoring/${serviceId}/history`,
        {
            params: {
                user_id: userId
            }
        }
    );

    return response.data.data;
};
