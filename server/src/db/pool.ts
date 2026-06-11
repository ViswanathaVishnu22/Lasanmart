import pg from "pg";
import { env, isProduction } from "../config/env.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ...(isProduction && {
    ssl: { rejectUnauthorized: false },
  }),
});

pool.on("error", (error) => {
  console.error("[postgres] Unexpected pool error", error);
});