import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { recordBundleCatalogView, recordBundleEnquiry, recordBundleViewInterest } from "../services/bundle.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const bundlesRouter = Router();

bundlesRouter.use(requireAuth, requireRole("business_owner"));

/** Silent admin notification when a business owner opens the full bundle plans list. */
bundlesRouter.post("/view-catalog", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await recordBundleCatalogView(req.user!.uid);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

/** Silent admin notification when a business owner opens bundle details. */
bundlesRouter.post(
  "/view-interest",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { bundleId, planName } = req.body as { bundleId?: number; planName?: string };
      if (!bundleId || !planName?.trim()) {
        throw new ApiError(400, "bundleId and planName are required");
      }
      await recordBundleViewInterest(req.user!.uid, bundleId, planName.trim());
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

/** Creates a lead + admin notification when business owner enquires. */
bundlesRouter.post("/enquire", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { bundleId, planName } = req.body as { bundleId?: number; planName?: string };
    if (!bundleId || !planName?.trim()) {
      throw new ApiError(400, "bundleId and planName are required");
    }
    await recordBundleEnquiry(req.user!.uid, bundleId, planName.trim());
    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});
