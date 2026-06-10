import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { ApiError } from "../middleware/error.middleware.js";
import {
  assertStaffPermission,
  getStaffPermissionsForUser,
  isMainAdminPhone,
} from "../services/staff-auth.service.js";
import { getBusinessClientDetail, listBusinessClients } from "../services/clients.service.js";
import { getUserById } from "../services/user.service.js";

export const clientsRouter = Router();

clientsRouter.use(requireAuth, requireRole("provider", "admin", "team_member"));

const requireOurClientsAccess = async (req: Request): Promise<void> => {
  const user = await getUserById(req.user!.uid);
  if (!user) throw new ApiError(404, "User not found");
  if (isMainAdminPhone(user.phone)) return;

  const { permissions } = await getStaffPermissionsForUser(user.uid, user.phone);
  assertStaffPermission(permissions, "ourClients");
};

clientsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireOurClientsAccess(req);
    const search = typeof req.query.q === "string" ? req.query.q : undefined;
    const clients = await listBusinessClients(search);
    res.json({ clients });
  } catch (error) {
    next(error);
  }
});

clientsRouter.get("/:clientUid", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireOurClientsAccess(req);
    const client = await getBusinessClientDetail(String(req.params.clientUid));
    res.json({ client });
  } catch (error) {
    next(error);
  }
});
