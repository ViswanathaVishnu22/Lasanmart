import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { getUserById, getUserByPhone, registerUser, updateUserName } from "../services/user.service.js";
import { normalizePhoneE164 } from "../utils/phone.js";
import { isAdminPhone } from "../config/adminPhones.js";
import { isStaffLoginPhone, getStaffPermissionsForUser } from "../services/staff-auth.service.js";
import {
  getPreferredLocation,
  updatePreferredLocation,
  type UpdatePreferredLocationInput,
} from "../services/profile.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const usersRouter = Router();

/** Public — check whether a phone number is already registered (pre-OTP). */
usersRouter.get("/check-phone", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const raw = typeof req.query.phone === "string" ? req.query.phone : "";
    if (!raw.trim()) {
      throw new ApiError(400, "phone is required");
    }

    let e164: string;
    try {
      e164 = normalizePhoneE164(raw);
    } catch {
      throw new ApiError(400, "Invalid phone number");
    }

    const user = await getUserByPhone(e164);
    const admin = isAdminPhone(e164);
    const staff = await isStaffLoginPhone(e164);
    res.json({
      exists: Boolean(user) || admin || staff,
      role: admin || staff ? null : (user?.role ?? null),
      phone: e164,
    });
  } catch (error) {
    next(error);
  }
});

/** First login — create user + profile in PostgreSQL after role selection. */
usersRouter.post("/register", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, role, name } = req.body as {
      phone?: string;
      role?: string;
      name?: string;
    };

    if (!role?.trim()) {
      throw new ApiError(400, "role is required");
    }

    const phoneRaw = phone?.trim() ?? req.user!.phone_number ?? "";
    if (phoneRaw && (isAdminPhone(phoneRaw) || (await isStaffLoginPhone(phoneRaw)))) {
      throw new ApiError(403, "This phone number must sign in through the login page");
    }

    const user = await registerUser({
      uid: req.user!.uid,
      phone: phone?.trim() ?? req.user!.phone_number ?? "",
      role: role.trim(),
      name: name?.trim(),
    });

    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
});

/** Returns the authenticated user's record from PostgreSQL. */
usersRouter.get("/me", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await getUserById(req.user!.uid);
    if (!user) {
      throw new ApiError(404, "User profile not found");
    }
    const staffMeta = await getStaffPermissionsForUser(user.uid, user.phone);
    res.json({
      user,
      canChangeAdminPassword: staffMeta.canChangePassword,
      mustChangePassword: staffMeta.mustChangePassword,
      permissions: staffMeta.permissions,
    });
  } catch (error) {
    next(error);
  }
});

usersRouter.patch("/me", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = req.body as { name?: string };
    if (!name || typeof name !== "string" || !name.trim()) {
      throw new ApiError(400, "name is required");
    }
    await updateUserName(req.user!.uid, name.trim());
    const user = await getUserById(req.user!.uid);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

usersRouter.get(
  "/me/location",
  requireAuth,
  requireRole("business_owner"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const location = await getPreferredLocation(req.user!.uid);
      res.json({ location });
    } catch (error) {
      next(error);
    }
  },
);

usersRouter.patch(
  "/me/location",
  requireAuth,
  requireRole("business_owner"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as UpdatePreferredLocationInput;
      const { label, city, state, latitude, longitude, source } = body;

      if (!source || (source !== "gps" && source !== "manual")) {
        throw new ApiError(400, "source must be gps or manual");
      }

      const location = await updatePreferredLocation(req.user!.uid, {
        label: typeof label === "string" ? label : "",
        city: typeof city === "string" ? city : "",
        state: typeof state === "string" ? state : "",
        latitude: typeof latitude === "number" ? latitude : undefined,
        longitude: typeof longitude === "number" ? longitude : undefined,
        source,
      });

      res.json({ location });
    } catch (error) {
      next(error);
    }
  },
);
