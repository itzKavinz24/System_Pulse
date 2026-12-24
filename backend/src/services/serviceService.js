import pool from "../config/db.js";

// Register a new service
export const createService = async (data) => {
  const {
    user_id,
    name,
    health_url,
    interval_seconds = 60,
    timeout_seconds = 5,
  } = data;

  const query = `
    INSERT INTO services (
      user_id,
      name,
      health_url,
      interval_seconds,
      timeout_seconds
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *
  `;

  const values = [
    user_id,
    name,
    health_url,
    interval_seconds,
    timeout_seconds
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
};


// Retrieve all services belonging to a user
export const getServicesByUser = async (user_id) => {

  const query = `
    SELECT *
    FROM services
    WHERE user_id = $1
    ORDER BY created_at DESC
  `;

  const result = await pool.query(query, [user_id]);

  return result.rows;
};