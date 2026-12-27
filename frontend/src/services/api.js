
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Attach JWT to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("systempulse_token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Handle invalid or expired JWT
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;

        const isLoginRequest = error.config?.url?.includes("/auth/login");

        if (status === 401 && !isLoginRequest) {
            localStorage.removeItem("systempulse_token");
            localStorage.removeItem("systempulse_user");

            window.location.assign("/login");
        }

        return Promise.reject(error);
    }
);

export default api;
