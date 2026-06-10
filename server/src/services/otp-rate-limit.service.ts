import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import { ApiError } from "../middleware/error.middleware.js";
import { normalizePhoneE164 } from "../utils/phone.js";

type OtpAction = "send" | "verify_fail";

const windowStartFor = (action: OtpAction, now = new Date()): Date => {
  const d = new Date(now);
  if (action === "send") {
    d.setMinutes(0, 0, 0);
    return d;
  }
  const windowMs = env.otpVerifyWindowMinutes * 60 * 1000;
  d.setTime(Math.floor(d.getTime() / windowMs) * windowMs);
  return d;
};

const maxForAction = (action: OtpAction): number =>
  action === "send" ? env.otpSendMaxPerHour : env.otpVerifyMaxPerWindow;

export const assertOtpRateLimit = async (
  rawPhone: string,
  action: OtpAction,
): Promise<void> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor(action);
  const max = maxForAction(action);

  const result = await pool.query<{ attempt_count: number }>(
    `SELECT attempt_count FROM otp_rate_limits
     WHERE phone = $1 AND action = $2 AND window_start = $3`,
    [phone, action, windowStart.toISOString()],
  );

  const count = result.rows[0]?.attempt_count ?? 0;
  if (count >= max) {
    const message =
      action === "send"
        ? `OTP send limit reached. Try again in up to 1 hour (max ${max} sends).`
        : `Too many incorrect OTP attempts. Try again in ${env.otpVerifyWindowMinutes} minutes.`;
    throw new ApiError(429, message);
  }
};

export const recordOtpAttempt = async (
  rawPhone: string,
  action: OtpAction,
): Promise<number> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor(action);

  const result = await pool.query<{ attempt_count: number }>(
    `INSERT INTO otp_rate_limits (phone, action, window_start, attempt_count)
     VALUES ($1, $2, $3, 1)
     ON CONFLICT (phone, action, window_start)
     DO UPDATE SET attempt_count = otp_rate_limits.attempt_count + 1
     RETURNING attempt_count`,
    [phone, action, windowStart.toISOString()],
  );

  return result.rows[0]?.attempt_count ?? 1;
};

/** OTP validity window shown to users (Firebase default ~5 minutes). */
export const OTP_VALIDITY_MINUTES = 5;

export const getOtpSendRemaining = async (rawPhone: string): Promise<number> => {
  const phone = normalizePhoneE164(rawPhone);
  const windowStart = windowStartFor("send");
  const result = await pool.query<{ attempt_count: number }>(
    `SELECT attempt_count FROM otp_rate_limits
     WHERE phone = $1 AND action = 'send' AND window_start = $2`,
    [phone, windowStart.toISOString()],
  );
  const used = result.rows[0]?.attempt_count ?? 0;
  return Math.max(0, env.otpSendMaxPerHour - used);
};
