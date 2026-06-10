import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  getProjectById,
  listProjectsForProvider,
  updateProject,
  displayToProjectStatus,
} from "../services/project.service.js";
import { ApiError } from "../middleware/error.middleware.js";

export const projectsRouter = Router();

projectsRouter.use(requireAuth, requireRole("provider", "admin", "team_member"));

projectsRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const projects = await listProjectsForProvider(req.user!.uid);
    res.json({ projects });
  } catch (error) {
    next(error);
  }
});

projectsRouter.get("/:projectId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const project = await getProjectById(String(req.params.projectId), req.user!.uid);
    res.json({ project });
  } catch (error) {
    next(error);
  }
});

projectsRouter.patch("/:projectId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, description, allottedName, allottedPhone } = req.body as {
      status?: string;
      description?: string;
      allottedName?: string;
      allottedPhone?: string;
    };

    const project = await updateProject(String(req.params.projectId), req.user!.uid, {
      status: status ? displayToProjectStatus(status) : undefined,
      description,
      allottedName,
      allottedPhone,
    });

    res.json({ project });
  } catch (error) {
    next(error);
  }
});

projectsRouter.patch("/:projectId/description", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { description } = req.body as { description?: string };
    if (description === undefined) throw new ApiError(400, "description is required");

    const project = await updateProject(String(req.params.projectId), req.user!.uid, {
      description,
    });

    res.json({ project });
  } catch (error) {
    next(error);
  }
});
