import {
    getIncidentsByUser,
    acknowledgeIncident,
    resolveIncident
} from "../services/incidentService.js";

// GET /api/incidents
export const fetchIncidents = async (req, res) => {
    try {
        // Extract user ID from verified JWT
        const user_id = req.user.id;

        const incidents = await getIncidentsByUser(user_id);

        return res.status(200).json({
            success: true,
            count: incidents.length,
            data: incidents
        });

    } catch (error) {
        console.error("Fetch incidents error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch incidents"
        });
    }
};

// PATCH /api/incidents/:id/acknowledge
export const acknowledgeIncidentController = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const incident = await acknowledgeIncident(id, user_id);

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found or cannot be acknowledged"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Incident acknowledged successfully",
            data: incident
        });

    } catch (error) {
        console.error("Acknowledge incident error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to acknowledge incident"
        });
    }
};

// PATCH /api/incidents/:id/resolve
export const resolveIncidentController = async (req, res) => {
    try {
        const { id } = req.params;
        const user_id = req.user.id;

        const incident = await resolveIncident(id, user_id);

        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found or already resolved"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Incident resolved successfully",
            data: incident
        });

    } catch (error) {
        console.error("Resolve incident error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to resolve incident"
        });
    }
};