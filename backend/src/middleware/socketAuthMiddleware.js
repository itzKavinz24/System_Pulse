
import jwt from "jsonwebtoken";

export const authenticateSocket = (socket, next) => {
    try {
        // Extract JWT from Socket.IO handshake
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(
                new Error("Authentication token is required.")
            );
        }

        // Verify JWT using existing authentication rules
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                issuer: "systempulse",
                audience: "systempulse-client"
            }
        );

        // Attach authenticated user information
        socket.user = {
            id: decoded.sub
        };

        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return next(
                new Error("Invalid or expired authentication token.")
            );
        }

        console.error("Socket authentication error:", error);

        next(new Error("Socket authentication failed."));
    }
};
