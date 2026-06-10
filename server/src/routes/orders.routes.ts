import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  getReviewPromptContext,
  listOrdersForBusinessOwner,
} from "../services/orders.service.js";

export const ordersRouter = Router();

ordersRouter.use(requireAuth, requireRole("business_owner"));

ordersRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orders = await listOrdersForBusinessOwner(req.user!.uid);
    res.json({ orders });
  } catch (error) {
    next(error);
  }
});

ordersRouter.get(
  "/review/:projectId",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const context = await getReviewPromptContext(req.user!.uid, String(req.params.projectId));
      res.json({ context });
    } catch (error) {
      next(error);
    }
  },
);
