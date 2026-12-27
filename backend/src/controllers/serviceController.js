
import {
    createService,
    getServicesByUser,
    updateService,
    deleteService
} from "../services/serviceService.js";

// CREATE SERVICE
export const registerService = async (req, res) => {
    try {
        // User ID comes from verified JWT
        const user_id = req.user.id;

        const {
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        } = req.body;

        // Validate required fields
        if (
            typeof name !== "string" ||
            typeof health_url !== "string" ||
            !name.trim() ||
            !health_url.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name and health URL are required."
            });
        }

        const service = await createService({
            user_id,
            name: name.trim(),
            health_url: health_url.trim(),
            interval_seconds,
            timeout_seconds
        });

        return res.status(201).json({
            success: true,
            message: "Service registered successfully.",
            data: service
        });

    } catch (error) {
        console.error("Service registration error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Service already exists for this user."
            });
        }

        if (error.code === "23514") {
            return res.status(400).json({
                success: false,
                message: "Invalid monitoring configuration."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// FETCH SERVICES
export const fetchServices = async (req, res) => {
    try {
        // Identify user from JWT
        const user_id = req.user.id;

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
            message: "Internal server error."
        });
    }
};


// UPDATE SERVICE
export const updateServiceController = async (req, res) => {
    try {
        const { id } = req.params;

        // User ID comes from verified JWT
        const user_id = req.user.id;

        const {
            name,
            health_url,
            interval_seconds,
            timeout_seconds
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof health_url !== "string" ||
            !name.trim() ||
            !health_url.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name and health URL are required."
            });
        }

        const service = await updateService(id, user_id, {
            name: name.trim(),
            health_url: health_url.trim(),
            interval_seconds,
            timeout_seconds
        });

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Service updated successfully.",
            data: service
        });

    } catch (error) {
        console.error("Update service error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Service name already exists."
            });
        }

        if (error.code === "23514") {
            return res.status(400).json({
                success: false,
                message: "Invalid monitoring configuration."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// DELETE SERVICE
export const deleteServiceController = async (req, res) => {
    try {
        const { id } = req.params;

        // User ID comes from JWT
        const user_id = req.user.id;

        const service = await deleteService(id, user_id);

        if (!service) {
            return res.status(404).json({
                success: false,
                message: "Service not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Service deleted successfully.",
            data: service
        });

    } catch (error) {
        console.error("Delete service error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
