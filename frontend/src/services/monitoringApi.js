import api from "./api";

export const getLatestServiceChecks = async (userId) => {
    const response = await api.get("/monitoring", {
        params: {
            user_id: userId
        }
    });

    return response.data.data;
};