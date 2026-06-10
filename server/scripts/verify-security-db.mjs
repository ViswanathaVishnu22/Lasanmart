import dotenv from "dotenv";
import pg from "pg";

dotenv.config();

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ?? "postgresql://lasanmart:lasanmart@localhost:5432/lasanmart",
});

const tables = await pool.query(
  `SELECT table_name FROM information_schema.tables
   WHERE table_schema = 'public'
     AND table_name IN ('admin_password_attempts', 'admin_audit_logs', 'admin_phone_credentials')
   ORDER BY 1`,
);

console.log("Security tables:", tables.rows.map((r) => r.table_name).join(", ") || "NONE");

const creds = await pool.query(
  "SELECT phone FROM admin_phone_credentials ORDER BY phone",
);
console.log("Admin phones seeded:", creds.rows.map((r) => r.phone).join(", ") || "NONE");

await pool.end();
