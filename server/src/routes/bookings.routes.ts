import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  createBooking,
  listBookingsForBusinessOwner,
  listBookingsForProvider,
} from "../services/booking.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const role = req.userRole;
    let bookings;

    if (role === "business_owner") {
      bookings = await listBookingsForBusinessOwner(req.user!.uid);
    } else if (role === "provider" || role === "admin" || role === "team_member") {
      bookings = await listBookingsForProvider(req.user!.uid);
    } else {
      throw new ApiError(403, "Forbidden");
    }

    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post("/", requireRole("business_owner"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { providerId, serviceId, serviceName, packageName, amount, currency } = req.body as {
      providerId?: string;
      serviceId?: string;
      serviceName?: string;
      packageName?: string;
      amount?: number;
      currency?: string;
    };

    if (!providerId || !serviceId || !serviceName || !packageName || amount === undefined) {
      throw new ApiError(
        400,
        "providerId, serviceId, serviceName, packageName, amount are required",
      );
    }

    const booking = await createBooking(req.user!.uid, {
      providerId,
      serviceId,
      serviceName,
      packageName,
      amount,
      currency,
    });

    res.status(201).json({ booking });
  } catch (error) {
    next(error);
  }
});
