import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  createOffer,
  deleteOffer,
  listOffers,
  toggleOfferStatus,
  updateOffer,
} from "../services/offer.service.js";
import { ApiError } from "../middleware/error.middleware.js";
import { logProviderSensitiveAction } from "../services/admin-audit.service.js";

export const offersRouter = Router();

offersRouter.use(requireAuth);

offersRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const role = req.userRole;
    const activeOnly = role === "business_owner";
    const offers = await listOffers(activeOnly);
    res.json({ offers });
  } catch (error) {
    next(error);
  }
});

offersRouter.post(
  "/",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { heading, description, buttonText, backgroundColor } = req.body as {
        heading?: string;
        description?: string;
        buttonText?: string;
        backgroundColor?: string;
      };

      if (!heading?.trim() || !description?.trim() || !buttonText?.trim()) {
        throw new ApiError(400, "heading, description, and buttonText are required");
      }

      const offer = await createOffer({
        heading: heading.trim(),
        description: description.trim(),
        buttonText: buttonText.trim(),
        backgroundColor: backgroundColor?.trim() || "from-blue-600 to-blue-800",
      });

      res.status(201).json({ offer });
    } catch (error) {
      next(error);
    }
  },
);

offersRouter.patch(
  "/:offerId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const offerId = Number(req.params.offerId);
      if (!Number.isFinite(offerId)) throw new ApiError(400, "Invalid offer id");

      const { heading, description, buttonText, backgroundColor } = req.body as {
        heading?: string;
        description?: string;
        buttonText?: string;
        backgroundColor?: string;
      };

      if (!heading?.trim() || !description?.trim() || !buttonText?.trim()) {
        throw new ApiError(400, "heading, description, and buttonText are required");
      }

      const offer = await updateOffer(offerId, {
        heading: heading.trim(),
        description: description.trim(),
        buttonText: buttonText.trim(),
        backgroundColor: backgroundColor?.trim() || "from-blue-600 to-blue-800",
      });

      res.json({ offer });
    } catch (error) {
      next(error);
    }
  },
);

offersRouter.patch(
  "/:offerId/status",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const offerId = Number(req.params.offerId);
      if (!Number.isFinite(offerId)) throw new ApiError(400, "Invalid offer id");

      const offer = await toggleOfferStatus(offerId);
      res.json({ offer });
    } catch (error) {
      next(error);
    }
  },
);

offersRouter.delete(
  "/:offerId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const offerId = Number(req.params.offerId);
      if (!Number.isFinite(offerId)) throw new ApiError(400, "Invalid offer id");

      await deleteOffer(offerId);
      await logProviderSensitiveAction(req, "offer_delete", { offerId });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);
