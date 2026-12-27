import api from "./api";

// Retrieve all services belonging to a user
export const getServices = async (userId) => {

    const response = await api.get("/services", {
        params: {
            user_id: userId,
        },
    });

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
export const deleteService = async (serviceId, userId) => {
    const response = await api.delete(`/services/${serviceId}`, {
        data: {
            user_id: userId
        }
    });

    return response.data.data;
};