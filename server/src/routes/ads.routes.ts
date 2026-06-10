import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  createAd,
  deleteAd,
  listAds,
  toggleAdStatus,
  updateAd,
} from "../services/ad.service.js";
import { ApiError } from "../middleware/error.middleware.js";
import { logProviderSensitiveAction } from "../services/admin-audit.service.js";

export const adsRouter = Router();

adsRouter.use(requireAuth);

adsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeOnly = req.userRole === "business_owner";
    const ads = await listAds(activeOnly);
    res.json({ ads });
  } catch (error) {
    next(error);
  }
});

adsRouter.post(
  "/",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { fileName, imageUrl, redirectUrl } = req.body as {
        fileName?: string;
        imageUrl?: string;
        redirectUrl?: string;
      };

      if (!fileName?.trim() || !imageUrl?.trim() || !redirectUrl?.trim()) {
        throw new ApiError(400, "fileName, imageUrl, and redirectUrl are required");
      }

      const ad = await createAd({
        fileName: fileName.trim(),
        imageUrl: imageUrl.trim(),
        redirectUrl: redirectUrl.trim(),
      });

      res.status(201).json({ ad });
    } catch (error) {
      next(error);
    }
  },
);

adsRouter.patch(
  "/:adId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adId = Number(req.params.adId);
      if (!Number.isFinite(adId)) throw new ApiError(400, "Invalid ad id");

      const { fileName, imageUrl, redirectUrl } = req.body as {
        fileName?: string;
        imageUrl?: string;
        redirectUrl?: string;
      };

      if (!fileName?.trim() || !imageUrl?.trim() || !redirectUrl?.trim()) {
        throw new ApiError(400, "fileName, imageUrl, and redirectUrl are required");
      }

      const ad = await updateAd(adId, {
        fileName: fileName.trim(),
        imageUrl: imageUrl.trim(),
        redirectUrl: redirectUrl.trim(),
      });

      res.json({ ad });
    } catch (error) {
      next(error);
    }
  },
);

adsRouter.patch(
  "/:adId/status",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adId = Number(req.params.adId);
      if (!Number.isFinite(adId)) throw new ApiError(400, "Invalid ad id");

      const ad = await toggleAdStatus(adId);
      res.json({ ad });
    } catch (error) {
      next(error);
    }
  },
);

adsRouter.delete(
  "/:adId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const adId = Number(req.params.adId);
      if (!Number.isFinite(adId)) throw new ApiError(400, "Invalid ad id");

      await deleteAd(adId);
      await logProviderSensitiveAction(req, "ad_delete", { adId });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);
