import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  recordCategoryView,
  recordServiceEnquiry,
  recordServiceViewInterest,
} from "../services/marketing.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const marketingRouter = Router();

marketingRouter.use(requireAuth, requireRole("business_owner"));

marketingRouter.post("/view-category", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { categoryName } = req.body as { categoryName?: string };
    if (!categoryName?.trim()) {
      throw new ApiError(400, "categoryName is required");
    }
    await recordCategoryView(req.user!.uid, categoryName.trim());
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

marketingRouter.post("/view-service", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { categoryName, serviceName } = req.body as {
      categoryName?: string;
      serviceName?: string;
    };
    if (!categoryName?.trim() || !serviceName?.trim()) {
      throw new ApiError(400, "categoryName and serviceName are required");
    }
    await recordServiceViewInterest(req.user!.uid, categoryName.trim(), serviceName.trim());
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

marketingRouter.post("/enquire", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { categoryId, serviceIndex, categoryName, serviceName, planName } = req.body as {
      categoryId?: number;
      serviceIndex?: number;
      categoryName?: string;
      serviceName?: string;
      planName?: string;
    };

    if (
      categoryId == null ||
      serviceIndex == null ||
      !categoryName?.trim() ||
      !serviceName?.trim() ||
      !planName?.trim()
    ) {
      throw new ApiError(400, "categoryId, serviceIndex, categoryName, serviceName, and planName are required");
    }

    await recordServiceEnquiry(req.user!.uid, {
      categoryId,
      serviceIndex,
      categoryName: categoryName.trim(),
      serviceName: serviceName.trim(),
      planName: planName.trim(),
    });

    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});
