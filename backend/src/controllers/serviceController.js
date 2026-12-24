import {
    createService,
    getServicesByUser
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