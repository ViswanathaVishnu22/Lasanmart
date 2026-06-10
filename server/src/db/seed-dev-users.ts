import { pool } from "./pool.js";

export const DEV_BUSINESS_UID = "dev-business-owner";
export const DEV_PROVIDER_UID = "dev-provider-user";

/** Seeds demo business + provider accounts for local dev auth bypass. */
export const ensureDevSeedUsers = async (): Promise<void> => {
  if (process.env.DEV_SKIP_AUTH !== "true") return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO users (uid, phone, role, name)
       VALUES ($1, $2, 'business_owner', $3)
       ON CONFLICT (uid) DO UPDATE SET role = EXCLUDED.role, name = EXCLUDED.name`,
      [DEV_BUSINESS_UID, "+919809999558", "Anil"],
    );

    await client.query(
      `INSERT INTO business_profiles (
        uid, full_name, phone, email, business_name, business_category,
        address, city, state, pincode, whatsapp_business, service_areas,
        profile_completed
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, TRUE)
       ON CONFLICT (uid) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         business_name = EXCLUDED.business_name,
         email = EXCLUDED.email,
         city = EXCLUDED.city,
         state = EXCLUDED.state`,
      [
        DEV_BUSINESS_UID,
        "Anil",
        "+919809999558",
        "anil@amritha.example.com",
        "Amritha Restaurant",
        "Restaurant",
        "123 MG Road",
        "Tirupati",
        "Andhra Pradesh",
        "517501",
        "+919809999558",
        JSON.stringify(["Tirupati"]),
      ],
    );

    await client.query(
      `INSERT INTO users (uid, phone, role, name)
       VALUES ($1, $2, 'provider', $3)
       ON CONFLICT (uid) DO UPDATE SET role = EXCLUDED.role, name = EXCLUDED.name`,
      [DEV_PROVIDER_UID, "+919876543210", "LaSan Mart Admin"],
    );

    await client.query(
      `INSERT INTO admin_profiles (uid, full_name, phone, role, department)
       VALUES ($1, $2, $3, 'admin', 'Operations')
       ON CONFLICT (uid) DO NOTHING`,
      [DEV_PROVIDER_UID, "LaSan Mart Admin", "+919876543210"],
    );

    await client.query("COMMIT");
    console.log("[dev] Seeded business + provider demo users");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
