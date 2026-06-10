import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { env } from "../config/env.js";
import { normalizePhoneE164 } from "../utils/phone.js";

const windowStartFor = (now = new Date()): Date => {
  const windowMs = env.adminPasswordWindowMinutes * 60 * 1000;
  const d = new Date(now);
  d.setTime(Math.floor(d.getTime() / windowMs) * windowMs);
  return d;
};

const countAttempts = async (
  phone: string,
  ip: string,
  windowStart: Date,
): Promise<number> => {
  const byPhone = await pool.query<{ attempt_count: number }>(
    `SELECT attempt_count FROM admin_password_attempts
     WHERE phone = $1 AND ip_address = '' AND window_start = $2`,
    [phone, windowStart.toISOString()],
  );
  const byIp = ip
    ? await pool.query<{ attempt_count: number }>(
        `SELECT attempt_count FROM admin_password_attempts
         WHERE phone = '' AND ip_address = $1 AND window_start = $2`,
        [ip, windowStart.toISOString()],
      )
    : { rows: [{ attempt_count: 0 }] };

  return Math.max(
    byPhone.rows[0]?.attempt_count ?? 0,
    byIp.rows[0]?.attempt_count ?? 0,
  );
};

const recordAttempt = async (
  phone: string,
  ip: string,
  windowStart: Date,
): Promise<number> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const bump = async (p: string, i: string): Promise<number> => {
      const result = await client.query<{ attempt_count: number }>(
        `INSERT INTO admin_password_attempts (phone, ip_address, window_start, attempt_count)
         VALUES ($1, $2, $3, 1)
         ON CONFLICT (phone, ip_address, window_start)
         DO UPDATE SET attempt_count = admin_password_attempts.attempt_count + 1
         RETURNING attempt_count`,
        [p, i, windowStart.toISOString()],
      );
      return result.rows[0]?.attempt_count ?? 1;
    };

    const phoneCount = await bump(phone, "");
    const ipCount = ip ? await bump("", ip) : 0;

    await client.query("COMMIT");
    return Math.max(phoneCount, ipCount);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/** Block admin password attempts after too many failures (per phone or IP). */
export const assertAdminPasswordRateLimit = async (
  rawPhone: string,
  ip: string,
): Promise<void> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor();
  const max = env.adminPasswordMaxAttempts;
  const count = await countAttempts(phone, ip, windowStart);

  if (count >= max) {
    throw new ApiError(
      429,
      `Too many incorrect password attempts. Try again in up to ${env.adminPasswordWindowMinutes} minutes.`,
    );
  }
};

export const recordAdminPasswordFailure = async (
  rawPhone: string,
  ip: string,
): Promise<number> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor();
  return recordAttempt(phone, ip, windowStart);
};

/** Clear failure counters after successful password verification. */
export const clearAdminPasswordFailures = async (
  rawPhone: string,
  ip: string,
): Promise<void> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor();
  await pool.query(
    `DELETE FROM admin_password_attempts
     WHERE window_start = $1
       AND ((phone = $2 AND ip_address = '') OR (phone = '' AND ip_address = $3))`,
    [windowStart.toISOString(), phone, ip],
  );
};
