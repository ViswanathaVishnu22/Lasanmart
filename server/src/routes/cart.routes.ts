import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  addCartItem,
  enquireCartItems,
  listCartItems,
  POPULAR_BUNDLE_PLANS,
  removeCartItem,
} from "../services/bundle.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const cartRouter = Router();

cartRouter.use(requireAuth, requireRole("business_owner"));

cartRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await listCartItems(req.user!.uid);
    res.json({ items });
  } catch (error) {
    next(error);
  }
});

cartRouter.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as {
      bundleId?: number;
      categoryId?: number;
      serviceIndex?: number;
      serviceName?: string;
      packageName?: string;
      categoryName?: string;
    };

    if (!body.packageName?.trim()) {
      throw new ApiError(400, "packageName is required");
    }

    const isServiceCart = Boolean(body.serviceName?.trim() && body.categoryName?.trim());

    let item;
    if (isServiceCart) {
      if (!Number.isFinite(body.categoryId) || !Number.isFinite(body.serviceIndex)) {
        throw new ApiError(400, "categoryId and serviceIndex are required for service cart items");
      }
      item = await addCartItem(req.user!.uid, {
        type: "service",
        categoryId: Number(body.categoryId),
        serviceIndex: Number(body.serviceIndex),
        categoryName: body.categoryName!.trim(),
        serviceName: body.serviceName!.trim(),
        packageName: body.packageName.trim(),
      });
    } else {
      if (!body.bundleId) {
        throw new ApiError(400, "bundleId is required for bundle cart items");
      }
      item = await addCartItem(req.user!.uid, {
        type: "bundle",
        bundleId: Number(body.bundleId),
        packageName: body.packageName.trim(),
        categoryName: body.categoryName?.trim() || POPULAR_BUNDLE_PLANS,
      });
    }

    res.status(201).json({ item });
  } catch (error) {
    next(error);
  }
});

cartRouter.post("/enquire", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { itemIds } = req.body as { itemIds?: string[] };
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      throw new ApiError(400, "itemIds array is required");
    }

    const result = await enquireCartItems(req.user!.uid, itemIds);
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
});

cartRouter.delete("/:itemId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await removeCartItem(req.user!.uid, String(req.params.itemId));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
