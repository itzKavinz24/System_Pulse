
import jwt from "jsonwebtoken";

export const authenticateToken = (req, res, next) => {
    try {
        // Read Authorization header
        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required."
            });
        }

        // Extract token
        const token = authHeader.split(" ")[1];

        // Verify token signature and expiration
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                issuer: "systempulse",
                audience: "systempulse-client"
            }
        );

        // Attach authenticated user information to request
        req.user = {
            id: decoded.sub
        };

        // Continue to controller
        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token."
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed."
        });
    }
};
