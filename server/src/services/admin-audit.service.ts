import type { Request } from "express";
import { pool } from "../db/pool.js";
import { getClientIp, getUserAgent } from "../utils/request-meta.js";
import { getUserById } from "./user.service.js";

export type AdminAuditAction =
  | "admin_login_success"
  | "admin_login_failed"
  | "admin_login_blocked"
  | "admin_password_change_success"
  | "admin_password_change_failed"
  | "staff_initial_password_set"
  | "service_delete"
  | "service_status_toggle"
  | "category_delete"
  | "ad_delete"
  | "offer_delete";

interface AuditEntry {
  action: AdminAuditAction;
  success: boolean;
  phone?: string | null;
  userUid?: string | null;
  metadata?: Record<string, unknown>;
}

export const logAdminAudit = async (req: Request, entry: AuditEntry): Promise<void> => {
  try {
    await pool.query(
      `INSERT INTO admin_audit_logs
         (action, success, phone, user_uid, ip_address, user_agent, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        entry.action,
        entry.success,
        entry.phone ?? null,
        entry.userUid ?? null,
        getClientIp(req) || null,
        getUserAgent(req),
        JSON.stringify(entry.metadata ?? {}),
      ],
    );
  } catch (error) {
    console.error("[audit] Failed to write admin audit log:", error);
  }
};

/** Log destructive or sensitive provider-side actions. */
export const logProviderSensitiveAction = async (
  req: Request,
  action: AdminAuditAction,
  metadata: Record<string, unknown>,
  success = true,
): Promise<void> => {
  const user = req.user?.uid ? await getUserById(req.user.uid) : null;
  await logAdminAudit(req, {
    action,
    success,
    phone: user?.phone ?? null,
    userUid: req.user?.uid ?? null,
    metadata,
  });
};
