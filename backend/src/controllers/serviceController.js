import {
    createService,
    getServicesByUser,
    updateService,
    deleteService
} from "../services/serviceService.js";
export const registerService = async (req, res) => {
    try {
        // 1. Extract data from request body
        const {
            user_id,
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        } = req.body;

        // 2. Validate required fields
        if (!user_id || !name || !health_url) {
            return res.status(400).json({
                success: false,
                message: "user_id, name and health_url are required"
            });
        }

        // 3. Call service layer
        const service = await createService({
            user_id,
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        });

        // 4. Send response
        return res.status(201).json({
            success: true,
            message: "Service registered successfully",
            data: service
        });

    } catch (error) {

        console.error("Service registration error:", error);

        // Duplicate service name
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Service already exists for this user"
            });
        }

        // Invalid user ID reference
        if (error.code === "23503") {
            return res.status(404).json({
                success: false,
                message: "User does not exist"
            });
        }

        // Database CHECK constraint violation
        if (error.code === "23514") {
            return res.status(400).json({
                success: false,
                message: "Invalid monitoring configuration"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
export const fetchServices = async (req, res) => {
    try {

        const { user_id } = req.query;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id is required"
            });
        }

        const services = await getServicesByUser(user_id);

        return res.status(200).json({
            success: true,
            count: services.length,
            data: services
        });

    } catch (error) {

        console.error("Fetch services error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
export const updateServiceController = async (req, res) => {
    try {

        // Get service ID from URL
        const { id } = req.params;

        // Get user ID and updated details from request body
        const {
            user_id,
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        } = req.body;

        // Validate required fields
        if (!user_id || !name || !health_url) {
            return res.status(400).json({
                success: false,
                message: "user_id, name and health_url are required"
            });
        }

        // Update service
        const service = await updateService(id, user_id, {
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        });

        // Check whether service exists
        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Service updated successfully",
            data: service
        });

    } catch (error) {

        console.error("Update service error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Service name already exists"
            });
        }

        if (error.code === "23514") {
            return res.status(400).json({
                success: false,
                message: "Invalid monitoring configuration"
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
export const deleteServiceController = async (req, res) => {
    try {

        const { id } = req.params;
        const { user_id } = req.body;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "user_id is required"
            });
        }

        const service = await deleteService(id, user_id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Service deleted successfully",
            data: service
        });

    } catch (error) {

        console.error("Delete service error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};
