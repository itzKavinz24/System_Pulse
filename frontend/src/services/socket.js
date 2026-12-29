import { io } from "socket.io-client";

const socket = io(
    import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
    {
        autoConnect: false,
        transports: ["websocket"],

        // Send the existing JWT during connection
        auth: (callback) => {
            const token = localStorage.getItem("systempulse_token");

            callback({ token });
        },

        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000
    }
);

export default socket;