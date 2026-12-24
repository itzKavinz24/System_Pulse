import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT) || 5432,

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000
});

export default pool;