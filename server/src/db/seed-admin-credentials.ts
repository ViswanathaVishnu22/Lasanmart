import { pool } from "./pool.js";
import { hashPassword } from "../services/password.service.js";

const ADMIN_ACCOUNTS = [
  { phone: "+919985810404", password: "Lasanmart@22", fullName: "LaSan Mart Admin" },
  { phone: "+917032360404", password: "Lasanmart@23", fullName: "LaSan Mart Admin" },
] as const;

/** Seeds admin phone credentials (passwords stored hashed only). */
export const ensureAdminCredentials = async (): Promise<void> => {
  for (const account of ADMIN_ACCOUNTS) {
    const hash = hashPassword(account.password);
    await pool.query(
      `INSERT INTO admin_phone_credentials (phone, password_hash, full_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (phone) DO NOTHING`,
      [account.phone, hash, account.fullName],
    );
  }
  console.log("[seed] Admin phone credentials ready");
};
