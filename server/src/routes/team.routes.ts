import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import { ApiError } from "../middleware/error.middleware.js";
import {
  assertStaffPermission,
  getStaffPermissionsForUser,
  isMainAdminPhone,
} from "../services/staff-auth.service.js";
import {
  createTeamMember,
  deleteTeamMember,
  listTeamMembers,
  updateTeamMember,
} from "../services/team.service.js";
import { normalizeStaffPermissions, type StaffPermissions } from "../types/staff-permissions.js";
import { getUserById } from "../services/user.service.js";

export const teamRouter = Router();

teamRouter.use(requireAuth, requireRole("provider", "admin", "team_member"));

const requireMyTeamAccess = async (req: Request): Promise<void> => {
  const user = await getUserById(req.user!.uid);
  if (!user) throw new ApiError(404, "User not found");
  if (isMainAdminPhone(user.phone)) return;

  const { permissions } = await getStaffPermissionsForUser(user.uid, user.phone);
  assertStaffPermission(permissions, "myTeam");
};

teamRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireMyTeamAccess(req);
    const members = await listTeamMembers();
    res.json({ members });
  } catch (error) {
    next(error);
  }
});

teamRouter.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireMyTeamAccess(req);

    const { fullName, phone, email, password, roleTitle, permissions } = req.body as {
      fullName?: string;
      phone?: string;
      email?: string;
      password?: string;
      roleTitle?: string;
      permissions?: StaffPermissions;
    };

    if (!fullName?.trim() || !phone?.trim() || !email?.trim() || !password?.trim() || !roleTitle?.trim()) {
      throw new ApiError(400, "fullName, phone, email, password, and roleTitle are required");
    }

    const member = await createTeamMember({
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      password: password.trim(),
      roleTitle: roleTitle.trim(),
      permissions: normalizeStaffPermissions(permissions),
      createdByUid: req.user!.uid,
    });

    res.status(201).json({ member });
  } catch (error) {
    next(error);
  }
});

teamRouter.patch("/:memberId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireMyTeamAccess(req);

    const { fullName, email, roleTitle, permissions, isActive, password } = req.body as {
      fullName?: string;
      email?: string;
      roleTitle?: string;
      permissions?: StaffPermissions;
      isActive?: boolean;
      password?: string;
    };

    const member = await updateTeamMember(String(req.params.memberId), {
      fullName,
      email,
      roleTitle,
      permissions: permissions ? normalizeStaffPermissions(permissions) : undefined,
      isActive,
      password,
    });

    res.json({ member });
  } catch (error) {
    next(error);
  }
});

teamRouter.delete("/:memberId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await requireMyTeamAccess(req);
    await deleteTeamMember(String(req.params.memberId));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
