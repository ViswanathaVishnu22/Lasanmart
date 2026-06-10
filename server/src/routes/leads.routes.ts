import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  createLead,
  convertLead,
  listLeadsForBusinessOwner,
  listLeadsForProvider,
  updateLeadStatus,
  type LeadStatus,
} from "../services/lead.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const leadsRouter = Router();

leadsRouter.use(requireAuth);

leadsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const role = req.userRole;
    let leads;

    if (role === "business_owner") {
      leads = await listLeadsForBusinessOwner(req.user!.uid);
    } else if (role === "provider" || role === "admin" || role === "team_member") {
      leads = await listLeadsForProvider(req.user!.uid);
    } else {
      throw new ApiError(403, "Forbidden");
    }

    res.json({ leads });
  } catch (error) {
    next(error);
  }
});

leadsRouter.post("/", requireRole("business_owner"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { providerId, serviceId, clientName, serviceName, location, notes } = req.body as {
      providerId?: string;
      serviceId?: string;
      clientName?: string;
      serviceName?: string;
      location?: string;
      notes?: string;
    };

    if (!providerId || !serviceId || !clientName || !serviceName || !location) {
      throw new ApiError(400, "providerId, serviceId, clientName, serviceName, location are required");
    }

    const lead = await createLead(req.user!.uid, {
      providerId,
      serviceId,
      clientName,
      serviceName,
      location,
      notes,
    });

    res.status(201).json({ lead });
  } catch (error) {
    next(error);
  }
});

leadsRouter.patch("/:leadId/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body as { status?: LeadStatus };
    if (!status) throw new ApiError(400, "status is required");

    const leadId = String(req.params.leadId);
    const lead = await updateLeadStatus(leadId, req.user!.uid, status, req.userRole);
    res.json({ lead });
  } catch (error) {
    next(error);
  }
});

leadsRouter.post("/:leadId/convert", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const leadId = String(req.params.leadId);
    const result = await convertLead(leadId, req.user!.uid, req.userRole);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});
