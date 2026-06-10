import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  countUnreadNotifications,
  getNotificationForUser,
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notification.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notifications = await listNotificationsForUser(req.user!.uid);
    res.json({ notifications });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.get("/unread-count", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const count = await countUnreadNotifications(req.user!.uid);
    res.json({ count });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.get("/:notificationId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notification = await getNotificationForUser(
      req.user!.uid,
      String(req.params.notificationId),
    );
    if (!notification) throw new ApiError(404, "Notification not found");
    res.json({ notification });
  } catch (error) {
    next(error);
  }
});

notificationsRouter.patch("/:notificationId/read", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await markNotificationRead(req.user!.uid, String(req.params.notificationId));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

notificationsRouter.post("/read-all", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await markAllNotificationsRead(req.user!.uid);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
