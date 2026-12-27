
import { createContext, useContext, useState } from "react";
import { loginUser } from "../services/authApi";

const AuthContext = createContext(null);

const clearStoredSession = () => {
    localStorage.removeItem("systempulse_token");
    localStorage.removeItem("systempulse_user");
};

// Check JWT expiry locally.
// This checks expiry only, not the token signature.
const isTokenExpired = (token) => {
    try {
        const payload = token.split(".")[1];

        if (!payload) return true;

        const base64 = payload
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const decoded = JSON.parse(
            atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))
        );

        if (typeof decoded.exp !== "number") return true;

        return decoded.exp * 1000 <= Date.now();
    } catch {
        return true;
    }
};

const getStoredSession = () => {
    const token = localStorage.getItem("systempulse_token");
    const savedUser = localStorage.getItem("systempulse_user");

    if (!token || !savedUser || isTokenExpired(token)) {
        clearStoredSession();
        return { token: null, user: null };
    }

    try {
        return {
            token,
            user: JSON.parse(savedUser)
        };
    } catch {
        clearStoredSession();
        return { token: null, user: null };
    }
};

export const AuthProvider = ({ children }) => {
    const [initialSession] = useState(getStoredSession);

    const [user, setUser] = useState(initialSession.user);
    const [token, setToken] = useState(initialSession.token);
    const [loading, setLoading] = useState(false);

    const login = async (email, password) => {
        try {
            setLoading(true);

            const response = await loginUser({
                email,
                password
            });

            const { user, token } = response.data;

            if (!user || !token || isTokenExpired(token)) {
                throw new Error("Invalid authentication response.");
            }

            localStorage.setItem("systempulse_token", token);
            localStorage.setItem(
                "systempulse_user",
                JSON.stringify(user)
            );

            setToken(token);
            setUser(user);

            return user;
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        clearStoredSession();
        setToken(null);
        setUser(null);
    };

    const isAuthenticated = Boolean(token && user);

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                isAuthenticated,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    return useContext(AuthContext);
};
