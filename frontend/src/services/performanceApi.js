import api from "./api";

export const getServiceCheckHistory = async (serviceId) => {
    const response = await api.get(
        `/monitoring/${serviceId}/history`
    );

    return response.data.data;
};