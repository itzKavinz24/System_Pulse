import { createContext, useContext, useState } from "react";
import { loginUser } from "../services/authApi";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(() => {
        const savedUser = localStorage.getItem("systempulse_user");
        return savedUser ? JSON.parse(savedUser) : null;
    });

    const [token, setToken] = useState(() => {
        return localStorage.getItem("systempulse_token");
    });

    const [loading, setLoading] = useState(false);

    // Login function
    const login = async (email, password) => {
        try {
            setLoading(true);

            const response = await loginUser({
                email,
                password
            });

            const { user, token } = response.data;

            localStorage.setItem("systempulse_token", token);
            localStorage.setItem("systempulse_user", JSON.stringify(user));

            setToken(token);
            setUser(user);

            return user;

        } finally {
            setLoading(false);
        }
    };

    // Logout function
    const logout = () => {
        localStorage.removeItem("systempulse_token");
        localStorage.removeItem("systempulse_user");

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

// Custom hook
export const useAuth = () => {
    return useContext(AuthContext);
};