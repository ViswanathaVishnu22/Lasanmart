import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireFirebaseAuth, requireRole } from "../middleware/auth.middleware.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getUserById } from "../services/user.service.js";
import { isAdminPhone } from "../config/adminPhones.js";
import {
  completeStaffInitialPassword,
  ensureStaffProviderUser,
  getStaffPermissionsForUser,
  isStaffLoginPhone,
  updateStaffPassword,
  upgradeStaffPasswordHashIfLegacy,
  verifyStaffPasswordForPhone,
} from "../services/staff-auth.service.js";
import {
  assertAdminPasswordRateLimit,
  clearAdminPasswordFailures,
  recordAdminPasswordFailure,
} from "../services/admin-password-rate-limit.service.js";
import { logAdminAudit } from "../services/admin-audit.service.js";
import { getClientIp } from "../utils/request-meta.js";
import {
  assertOtpRateLimit,
  getOtpSendRemaining,
  OTP_VALIDITY_MINUTES,
  recordOtpAttempt,
} from "../services/otp-rate-limit.service.js";
import {
  createUserSession,
  refreshUserSession,
  revokeUserSession,
  listUserDevices,
} from "../services/session.service.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { env } from "../config/env.js";

export const authRouter = Router();

/** Pre-send rate check + record (call before Firebase OTP send). */
authRouter.post("/otp/pre-send", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body as { phone?: string };
    if (!phone?.trim()) throw new ApiError(400, "phone is required");

    const e164 = normalizePhoneE164(phone);
    await assertOtpRateLimit(e164, "send");
    const attemptCount = await recordOtpAttempt(e164, "send");
    const remaining = await getOtpSendRemaining(e164);

    res.json({
      allowed: true,
      otpValidityMinutes: OTP_VALIDITY_MINUTES,
      sendsRemaining: remaining,
      sendCount: attemptCount,
    });
  } catch (error) {
    next(error);
  }
});

/** Record a failed OTP verification attempt. */
authRouter.post("/otp/verify-failed", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone } = req.body as { phone?: string };
    if (!phone?.trim()) throw new ApiError(400, "phone is required");

    const e164 = normalizePhoneE164(phone);
    await assertOtpRateLimit(e164, "verify_fail");
    const count = await recordOtpAttempt(e164, "verify_fail");

    res.json({ recorded: true, failedAttempts: count });
  } catch (error) {
    next(error);
  }
});

/**
 * After Firebase OTP verification, mint access + refresh tokens.
 * Requires Firebase Bearer token. Does NOT modify user data.
 */
authRouter.post("/session", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { deviceId, deviceLabel } = req.body as {
      deviceId?: string;
      deviceLabel?: string;
    };

    if (!deviceId?.trim()) throw new ApiError(400, "deviceId is required");

    const uid = req.user!.uid;
    const user = await getUserById(uid);
    if (!user) throw new ApiError(404, "User not found");

    const tokens = await createUserSession(
      uid,
      deviceId.trim(),
      deviceLabel?.trim() || "Web browser",
      req,
    );

    res.status(201).json({ ...tokens, user });
  } catch (error) {
    next(error);
  }
});

/** Rotate refresh token and issue new access token (auto-login). */
authRouter.post("/refresh", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken, deviceId } = req.body as {
      refreshToken?: string;
      deviceId?: string;
    };

    if (!refreshToken?.trim() || !deviceId?.trim()) {
      throw new ApiError(400, "refreshToken and deviceId are required");
    }

    const tokens = await refreshUserSession(refreshToken.trim(), deviceId.trim(), req);
    const user = await getUserById(tokens.userUid);
    if (!user) throw new ApiError(401, "Session invalid");

    res.json({ ...tokens, user });
  } catch (error) {
    next(error);
  }
});

/** Logout — revokes refresh token only; user data stays in database. */
authRouter.post("/logout", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken, deviceId } = req.body as {
      refreshToken?: string;
      deviceId?: string;
    };

    if (refreshToken?.trim() && deviceId?.trim()) {
      await revokeUserSession(refreshToken.trim(), deviceId.trim());
    }

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/devices", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const devices = await listUserDevices(req.user!.uid);
    res.json({ devices });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/otp/config", (_req: Request, res: Response) => {
  res.json({
    otpValidityMinutes: OTP_VALIDITY_MINUTES,
    maxSendsPerHour: env.otpSendMaxPerHour,
    maxVerifyFailuresPerWindow: env.otpVerifyMaxPerWindow,
    verifyWindowMinutes: env.otpVerifyWindowMinutes,
    refreshTokenTtlDays: env.refreshTokenTtlDays,
    adminPasswordMaxAttempts: env.adminPasswordMaxAttempts,
    adminPasswordWindowMinutes: env.adminPasswordWindowMinutes,
  });
});

/**
 * After Firebase OTP — tells the client the next login step without exposing admin numbers publicly.
 */
authRouter.get(
  "/login/next-step",
  requireAuth,
  requireFirebaseAuth,
  async (req: Request, res: Response) => {
    const firebasePhone = req.user!.phone_number ?? "";
    const requiresPassword = firebasePhone ? await isStaffLoginPhone(firebasePhone) : false;
    res.json({
      nextStep: requiresPassword ? "admin_password" : "complete_session",
    });
  },
);

/**
 * Admin login — after Firebase OTP, verify password and create provider session.
 * Auto-registers provider account for admin phones (no role selection).
 */
authRouter.post(
  "/admin/login",
  requireAuth,
  requireFirebaseAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    const firebasePhone = req.user!.phone_number ?? "";
    const clientIp = getClientIp(req);

    try {
      const { password, deviceId, deviceLabel } = req.body as {
        password?: string;
        deviceId?: string;
        deviceLabel?: string;
      };

      if (!password?.trim()) throw new ApiError(400, "password is required");
      if (!deviceId?.trim()) throw new ApiError(400, "deviceId is required");

      if (!firebasePhone || !(await isStaffLoginPhone(firebasePhone))) {
        throw new ApiError(403, "Invalid login credentials");
      }

      try {
        await assertAdminPasswordRateLimit(firebasePhone, clientIp);
      } catch (rateError) {
        await logAdminAudit(req, {
          action: "admin_login_blocked",
          success: false,
          phone: firebasePhone,
          userUid: req.user!.uid,
        });
        throw rateError;
      }

      const valid = await verifyStaffPasswordForPhone(firebasePhone, password.trim());
      if (!valid) {
        await recordAdminPasswordFailure(firebasePhone, clientIp);
        await logAdminAudit(req, {
          action: "admin_login_failed",
          success: false,
          phone: firebasePhone,
          userUid: req.user!.uid,
        });
        throw new ApiError(401, "Incorrect password");
      }

      await clearAdminPasswordFailures(firebasePhone, clientIp);
      await upgradeStaffPasswordHashIfLegacy(firebasePhone, password.trim());

      const user = await ensureStaffProviderUser(req.user!.uid, firebasePhone);
      const tokens = await createUserSession(
        user.uid,
        deviceId.trim(),
        deviceLabel?.trim() || "Admin device",
        req,
      );

      await logAdminAudit(req, {
        action: "admin_login_success",
        success: true,
        phone: firebasePhone,
        userUid: user.uid,
      });

      res.status(201).json({
        ...tokens,
        user: {
          uid: user.uid,
          phone: user.phone,
          role: user.role,
          name: user.name,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        mustChangePassword: user.mustChangePassword,
        permissions: user.permissions,
      });
    } catch (error) {
      next(error);
    }
  },
);

/** First staff login — set a new password after signing in with the one-time password. */
authRouter.post(
  "/admin/complete-password-setup",
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { newPassword } = req.body as { newPassword?: string };
      if (!newPassword?.trim()) {
        throw new ApiError(400, "newPassword is required");
      }

      const user = await getUserById(req.user!.uid);
      if (!user) throw new ApiError(404, "User not found");

      const staffMeta = await getStaffPermissionsForUser(user.uid, user.phone);
      if (!staffMeta.mustChangePassword) {
        throw new ApiError(400, "Password setup is not required");
      }

      await completeStaffInitialPassword(user.phone, newPassword.trim());

      await logAdminAudit(req, {
        action: "staff_initial_password_set",
        success: true,
        phone: user.phone,
        userUid: user.uid,
      });

      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  },
);

/** Change admin password — requires fresh Firebase OTP + current password. */
authRouter.post(
  "/admin/change-password",
  requireAuth,
  requireFirebaseAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    const firebasePhone = req.user!.phone_number ?? "";
    const clientIp = getClientIp(req);

    try {
      const { currentPassword, newPassword } = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };

      if (!currentPassword?.trim() || !newPassword?.trim()) {
        throw new ApiError(400, "currentPassword and newPassword are required");
      }

      if (!firebasePhone || !(await isStaffLoginPhone(firebasePhone))) {
        throw new ApiError(403, "Password change is not available for this account");
      }

      await assertAdminPasswordRateLimit(firebasePhone, clientIp);

      try {
        await updateStaffPassword(firebasePhone, currentPassword.trim(), newPassword.trim());
        await clearAdminPasswordFailures(firebasePhone, clientIp);
        await logAdminAudit(req, {
          action: "admin_password_change_success",
          success: true,
          phone: firebasePhone,
          userUid: req.user!.uid,
        });
        res.json({ success: true });
      } catch (error) {
        if (error instanceof ApiError && error.statusCode === 401) {
          await recordAdminPasswordFailure(firebasePhone, clientIp);
        }
        await logAdminAudit(req, {
          action: "admin_password_change_failed",
          success: false,
          phone: firebasePhone,
          userUid: req.user!.uid,
          metadata: {
            reason: error instanceof ApiError ? error.message : "unknown",
          },
        });
        throw error;
      }
    } catch (error) {
      next(error);
    }
  },
);
