
import jwt from "jsonwebtoken";
import { registerUser, loginUser } from "../services/authService.js";

// USER REGISTRATION
export const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        const trimmedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (trimmedName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name cannot exceed 100 characters."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid email address."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const user = await registerUser(
            trimmedName,
            normalizedEmail,
            password
        );

        return res.status(201).json({
            success: true,
            message: "User registered successfully.",
            data: user
        });

    } catch (error) {
        console.error("Registration error:", error);

        if (
            error.message === "EMAIL_ALREADY_EXISTS" ||
            error.code === "23505"
        ) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed."
        });
    }
};

// USER LOGIN
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Verify user credentials
        const user = await loginUser(
            normalizedEmail,
            password
        );

        // Ensure JWT secret is configured
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured.");
        }

        // Generate signed access token
        const token = jwt.sign(
            { sub: user.id },
            process.env.JWT_SECRET,
            {
                expiresIn: "15m",
                issuer: "systempulse",
                audience: "systempulse-client"
            }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: {
                user,
                token
            }
        });

    } catch (error) {
        if (error.message === "INVALID_CREDENTIALS") {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed."
        });
    }
};
