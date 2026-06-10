import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  getAdminProfile,
  getBusinessProfile,
  isBusinessProfileComplete,
  updateAdminProfile,
  updateBusinessProfile,
} from "../services/profile.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const profilesRouter = Router();

profilesRouter.use(requireAuth);

profilesRouter.get("/business/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await getBusinessProfile(req.user!.uid);
    if (!profile) throw new ApiError(404, "Business profile not found");
    res.json({ profile, complete: isBusinessProfileComplete(profile) });
  } catch (error) {
    next(error);
  }
});

profilesRouter.get("/business/me/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await getBusinessProfile(req.user!.uid);
    if (!profile) throw new ApiError(404, "Business profile not found");
    res.json({ complete: isBusinessProfileComplete(profile) });
  } catch (error) {
    next(error);
  }
});

profilesRouter.patch("/business/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await updateBusinessProfile(req.user!.uid, req.body);
    res.json({ profile });
  } catch (error) {
    next(error);
  }
});

profilesRouter.get("/admin/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await getAdminProfile(req.user!.uid);
    if (!profile) throw new ApiError(404, "Admin profile not found");
    res.json({ profile });
  } catch (error) {
    next(error);
  }
});

profilesRouter.patch("/admin/me", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await updateAdminProfile(req.user!.uid, req.body);
    res.json({ profile });
  } catch (error) {
    next(error);
  }
});
