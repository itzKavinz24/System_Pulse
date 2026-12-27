
import pool from "../config/db.js";
import bcrypt from "bcryptjs";

// Register a new user
export const registerUser = async (name, email, password) => {
    const existingUser = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email]
    );

    if (existingUser.rows.length > 0) {
        throw new Error("EMAIL_ALREADY_EXISTS");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await pool.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [name, email, passwordHash]
    );

    return result.rows[0];
};

// Authenticate an existing user
export const loginUser = async (email, password) => {
    const result = await pool.query(
        `SELECT id, name, email, password_hash
         FROM users
         WHERE email = $1`,
        [email]
    );

    // Use the same error for unknown email and wrong password
    if (result.rows.length === 0) {
        throw new Error("INVALID_CREDENTIALS");
    }

    const user = result.rows[0];

    // Compare entered password with stored bcrypt hash
    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        throw new Error("INVALID_CREDENTIALS");
    }

    // Never return the password hash
    return {
        id: user.id,
        name: user.name,
        email: user.email
    };
};
