import api from "./api";

export const getIncidents = async (userId) => {
    const response = await api.get("/incidents", {
        params: {
            user_id: userId
        }
    });

    return response.data.data;
};