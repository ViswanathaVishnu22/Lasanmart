import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { getProviderDashboardStats } from "../services/dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth, requireRole("provider", "admin", "team_member"));

dashboardRouter.get("/provider-stats", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await getProviderDashboardStats(req.user!.uid);
    res.json({ stats });
  } catch (error) {
    next(error);
  }
});
