import type { Request } from "express";
import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getUserById } from "./user.service.js";
import {
  createAccessToken,
  generateRefreshToken,
  hashToken,
} from "./token.service.js";

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: number;
  refreshExpiresAt: string;
  sessionId: string;
  userUid: string;
}

interface SessionRow {
  id: string;
  user_uid: string;
  refresh_token_hash: string;
  device_id: string;
  expires_at: Date;
  revoked_at: Date | null;
}

const refreshExpiresAt = (): Date => {
  const d = new Date();
  d.setDate(d.getDate() + env.refreshTokenTtlDays);
  return d;
};

export const createUserSession = async (
  uid: string,
  deviceId: string,
  deviceLabel: string,
  req: Request,
): Promise<SessionTokens> => {
  const user = await getUserById(uid);
  if (!user) throw new ApiError(404, "User not found");

  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);
  const expiresAt = refreshExpiresAt();

  const result = await pool.query<{ id: string }>(
    `INSERT INTO user_sessions (
      user_uid, refresh_token_hash, device_id, device_label,
      user_agent, ip_address, expires_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id`,
    [
      uid,
      refreshTokenHash,
      deviceId,
      deviceLabel.slice(0, 255),
      String(req.headers["user-agent"] ?? "").slice(0, 500),
      req.ip ?? null,
      expiresAt.toISOString(),
    ],
  );

  const sessionId = result.rows[0].id;
  const accessToken = createAccessToken(uid, user.role);

  return {
    accessToken,
    refreshToken,
    accessExpiresIn: env.accessTokenTtlSeconds,
    refreshExpiresAt: expiresAt.toISOString(),
    sessionId,
    userUid: uid,
  };
};

export const refreshUserSession = async (
  refreshToken: string,
  deviceId: string,
  req: Request,
): Promise<SessionTokens> => {
  const hash = hashToken(refreshToken);

  const result = await pool.query<SessionRow>(
    `SELECT * FROM user_sessions
     WHERE refresh_token_hash = $1 AND device_id = $2
     LIMIT 1`,
    [hash, deviceId],
  );

  const session = result.rows[0];
  if (!session) throw new ApiError(401, "Invalid refresh token");
  if (session.revoked_at) throw new ApiError(401, "Session revoked");
  if (new Date(session.expires_at) <= new Date()) {
    throw new ApiError(401, "Session expired. Please log in again.");
  }

  const user = await getUserById(session.user_uid);
  if (!user) throw new ApiError(401, "User not found");

  const newRefreshToken = generateRefreshToken();
  const newHash = hashToken(newRefreshToken);
  const expiresAt = refreshExpiresAt();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE user_sessions SET revoked_at = NOW() WHERE id = $1`,
      [session.id],
    );

    const inserted = await client.query<{ id: string }>(
      `INSERT INTO user_sessions (
        user_uid, refresh_token_hash, device_id, device_label,
        user_agent, ip_address, expires_at, rotated_from, last_used_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      RETURNING id`,
      [
        session.user_uid,
        newHash,
        deviceId,
        "Rotated session",
        String(req.headers["user-agent"] ?? "").slice(0, 500),
        req.ip ?? null,
        expiresAt.toISOString(),
        session.id,
      ],
    );

    await client.query("COMMIT");

    return {
      accessToken: createAccessToken(user.uid, user.role),
      refreshToken: newRefreshToken,
      accessExpiresIn: env.accessTokenTtlSeconds,
      refreshExpiresAt: expiresAt.toISOString(),
      sessionId: inserted.rows[0].id,
      userUid: user.uid,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

/** Revokes session tokens only — user profile data is never deleted. */
export const revokeUserSession = async (
  refreshToken: string,
  deviceId: string,
): Promise<void> => {
  const hash = hashToken(refreshToken);
  await pool.query(
    `UPDATE user_sessions SET revoked_at = NOW()
     WHERE refresh_token_hash = $1 AND device_id = $2 AND revoked_at IS NULL`,
    [hash, deviceId],
  );
};

export const revokeAllUserSessions = async (uid: string): Promise<void> => {
  await pool.query(
    `UPDATE user_sessions SET revoked_at = NOW()
     WHERE user_uid = $1 AND revoked_at IS NULL`,
    [uid],
  );
};

export const listUserDevices = async (uid: string) => {
  const result = await pool.query<{
    id: string;
    device_id: string;
    device_label: string;
    created_at: Date;
    last_used_at: Date;
    expires_at: Date;
    revoked_at: Date | null;
  }>(
    `SELECT id, device_id, device_label, created_at, last_used_at, expires_at, revoked_at
     FROM user_sessions WHERE user_uid = $1
     ORDER BY last_used_at DESC LIMIT 20`,
    [uid],
  );
  return result.rows;
};

export const touchSession = async (sessionId: string): Promise<void> => {
  await pool.query(`UPDATE user_sessions SET last_used_at = NOW() WHERE id = $1`, [sessionId]);
};
