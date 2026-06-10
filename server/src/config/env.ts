import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (raw: string | undefined): string[] => {
  if (!raw) return ["http://localhost:5173"];
  return raw.split(",").map((o) => o.trim()).filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT ?? 3001),
  nodeEnv: process.env.NODE_ENV ?? "development",
  devSkipAuth: process.env.DEV_SKIP_AUTH === "true",
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgresql://lasanmart:lasanmart@localhost:5432/lasanmart",
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS,
  },
  jwtSecret: process.env.JWT_SECRET ?? "lasanmart-dev-jwt-secret-change-me",
  accessTokenTtlSeconds: Number(process.env.ACCESS_TOKEN_TTL_SECONDS ?? 900),
  refreshTokenTtlDays: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 7),
  otpSendMaxPerHour: Number(process.env.OTP_SEND_MAX_PER_HOUR ?? 5),
  otpVerifyMaxPerWindow: Number(process.env.OTP_VERIFY_MAX_PER_WINDOW ?? 5),
  otpVerifyWindowMinutes: Number(process.env.OTP_VERIFY_WINDOW_MINUTES ?? 15),
  adminPasswordMaxAttempts: Number(process.env.ADMIN_PASSWORD_MAX_ATTEMPTS ?? 5),
  adminPasswordWindowMinutes: Number(process.env.ADMIN_PASSWORD_WINDOW_MINUTES ?? 15),
  /** Server-side secret mixed into password hashes (set in production .env). */
  passwordPepper: process.env.PASSWORD_PEPPER ?? "",
} as const;

export const isProduction = env.nodeEnv === "production";
