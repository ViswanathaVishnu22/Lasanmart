import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { listReviews, submitReview } from "../services/review.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const reviewsRouter = Router();

reviewsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { serviceId, bundleId, packageName } = req.query as {
      serviceId?: string;
      bundleId?: string;
      packageName?: string;
    };

    const reviews = await listReviews({
      serviceId,
      bundleId: bundleId !== undefined ? Number(bundleId) : undefined,
      packageName,
    });

    res.json({ reviews });
  } catch (error) {
    next(error);
  }
});

reviewsRouter.post("/", requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { projectId, rating, comment } = req.body as {
      projectId?: string;
      rating?: number;
      comment?: string;
    };

    if (!projectId || rating === undefined || !comment) {
      throw new ApiError(400, "projectId, rating, and comment are required");
    }

    const review = await submitReview(req.user!.uid, { projectId, rating, comment });
    res.status(201).json({ review });
  } catch (error) {
    next(error);
  }
});
