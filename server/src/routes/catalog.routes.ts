import { Router, type Request, type Response, type NextFunction } from "express";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import {
  createCategory,
  createService,
  deleteCategory,
  deleteService,
  getCategoryById,
  getServiceById,
  listAllServices,
  listCategories,
  listServicesForCategory,
  toggleCategoryStatus,
  toggleServiceStatus,
  updateCategory,
  updateService,
  listPopularServices,
  type ServicePackage,
} from "../services/catalog.service.js";
import {
  createBundlePlan,
  deleteBundlePlan,
  getBundlePlanById,
  listBundlePlans,
  toggleBundlePlanStatus,
  updateBundlePlan,
} from "../services/bundle-plan.service.js";
import { ApiError } from "../middleware/error.middleware.js";
import { logProviderSensitiveAction } from "../services/admin-audit.service.js";

export const catalogRouter = Router();

catalogRouter.use(requireAuth);

catalogRouter.get("/categories", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeOnly = req.userRole === "business_owner";
    const categories = await listCategories(activeOnly);
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/categories/:categoryId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categoryId = Number(req.params.categoryId);
    if (!Number.isFinite(categoryId)) throw new ApiError(400, "Invalid category id");

    const activeOnly = req.userRole === "business_owner";
    const category = await getCategoryById(categoryId, activeOnly);
    if (!category) throw new ApiError(404, "Category not found");
    res.json({ category });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get(
  "/categories/:categoryId/services",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const categoryId = Number(req.params.categoryId);
      if (!Number.isFinite(categoryId)) throw new ApiError(400, "Invalid category id");

      const activeOnly = req.userRole === "business_owner";
      const services = await listServicesForCategory(categoryId, activeOnly);
      res.json({ services });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.get("/services", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeOnly = req.userRole === "business_owner";
    const services = await listAllServices(activeOnly);
    res.json({ services });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/services/popular", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeOnly = req.userRole === "business_owner";
    const services = await listPopularServices(activeOnly);
    res.json({ services });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/services/:serviceId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const serviceId = Number(req.params.serviceId);
    if (!Number.isFinite(serviceId)) throw new ApiError(400, "Invalid service id");

    const activeOnly = req.userRole === "business_owner";
    const service = await getServiceById(serviceId, activeOnly);
    if (!service) throw new ApiError(404, "Service not found");
    res.json({ service });
  } catch (error) {
    next(error);
  }
});

catalogRouter.post(
  "/categories",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, icon, color } = req.body as { name?: string; icon?: string; color?: string };
      if (!name?.trim()) throw new ApiError(400, "name is required");

      const category = await createCategory({
        name: name.trim(),
        icon: icon?.trim() || "📱",
        color: color?.trim() || "bg-purple-600",
      });
      res.status(201).json({ category });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/categories/:categoryId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const categoryId = Number(req.params.categoryId);
      if (!Number.isFinite(categoryId)) throw new ApiError(400, "Invalid category id");

      const { name, icon, color } = req.body as { name?: string; icon?: string; color?: string };
      if (!name?.trim()) throw new ApiError(400, "name is required");

      const category = await updateCategory(categoryId, {
        name: name.trim(),
        icon: icon?.trim() || "📱",
        color: color?.trim() || "bg-purple-600",
      });
      res.json({ category });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/categories/:categoryId/status",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const categoryId = Number(req.params.categoryId);
      if (!Number.isFinite(categoryId)) throw new ApiError(400, "Invalid category id");

      const category = await toggleCategoryStatus(categoryId);
      res.json({ category });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.delete(
  "/categories/:categoryId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const categoryId = Number(req.params.categoryId);
      if (!Number.isFinite(categoryId)) throw new ApiError(400, "Invalid category id");

      await deleteCategory(categoryId);
      await logProviderSensitiveAction(req, "category_delete", { categoryId });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.post(
  "/services",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { categoryId, name, description, imageUrl, packages, isPopular } = req.body as {
        categoryId?: number;
        name?: string;
        description?: string;
        imageUrl?: string;
        packages?: ServicePackage[];
        isPopular?: boolean;
      };

      if (!categoryId || !name?.trim() || !description?.trim()) {
        throw new ApiError(400, "categoryId, name, and description are required");
      }

      const service = await createService({
        categoryId,
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl?.trim() || "",
        packages: packages ?? [],
        isPopular: Boolean(isPopular),
      });
      res.status(201).json({ service });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/services/:serviceId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isFinite(serviceId)) throw new ApiError(400, "Invalid service id");

      const { categoryId, name, description, imageUrl, packages, isPopular } = req.body as {
        categoryId?: number;
        name?: string;
        description?: string;
        imageUrl?: string;
        packages?: ServicePackage[];
        isPopular?: boolean;
      };

      if (!categoryId || !name?.trim() || !description?.trim()) {
        throw new ApiError(400, "categoryId, name, and description are required");
      }

      const service = await updateService(serviceId, {
        categoryId,
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl?.trim() || "",
        packages: packages ?? [],
        isPopular: Boolean(isPopular),
      });
      res.json({ service });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/services/:serviceId/status",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isFinite(serviceId)) throw new ApiError(400, "Invalid service id");

      const service = await toggleServiceStatus(serviceId);
      await logProviderSensitiveAction(req, "service_status_toggle", {
        serviceId,
        isActive: service.isActive,
      });
      res.json({ service });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.delete(
  "/services/:serviceId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const serviceId = Number(req.params.serviceId);
      if (!Number.isFinite(serviceId)) throw new ApiError(400, "Invalid service id");

      await deleteService(serviceId);
      await logProviderSensitiveAction(req, "service_delete", { serviceId });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.get("/bundle-plans", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const activeOnly = req.userRole === "business_owner";
    const bundles = await listBundlePlans(activeOnly);
    res.json({ bundles });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get("/bundle-plans/:bundleId", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bundleId = Number(req.params.bundleId);
    if (!Number.isFinite(bundleId)) throw new ApiError(400, "Invalid bundle id");

    const activeOnly = req.userRole === "business_owner";
    const bundle = await getBundlePlanById(bundleId, activeOnly);
    if (!bundle) throw new ApiError(404, "Bundle plan not found");
    res.json({ bundle });
  } catch (error) {
    next(error);
  }
});

catalogRouter.post(
  "/bundle-plans",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, description, imageUrl, services, isPopular } = req.body as {
        name?: string;
        description?: string;
        imageUrl?: string;
        services?: string[];
        isPopular?: boolean;
      };

      if (!name?.trim() || !description?.trim()) {
        throw new ApiError(400, "name and description are required");
      }

      const bundle = await createBundlePlan({
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl?.trim() || "",
        services: services ?? [],
        isPopular: Boolean(isPopular),
      });
      res.status(201).json({ bundle });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/bundle-plans/:bundleId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bundleId = Number(req.params.bundleId);
      if (!Number.isFinite(bundleId)) throw new ApiError(400, "Invalid bundle id");

      const { name, description, imageUrl, services, isPopular } = req.body as {
        name?: string;
        description?: string;
        imageUrl?: string;
        services?: string[];
        isPopular?: boolean;
      };

      if (!name?.trim() || !description?.trim()) {
        throw new ApiError(400, "name and description are required");
      }

      const bundle = await updateBundlePlan(bundleId, {
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl?.trim() || "",
        services: services ?? [],
        isPopular: Boolean(isPopular),
      });
      res.json({ bundle });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.patch(
  "/bundle-plans/:bundleId/status",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bundleId = Number(req.params.bundleId);
      if (!Number.isFinite(bundleId)) throw new ApiError(400, "Invalid bundle id");

      const bundle = await toggleBundlePlanStatus(bundleId);
      res.json({ bundle });
    } catch (error) {
      next(error);
    }
  },
);

catalogRouter.delete(
  "/bundle-plans/:bundleId",
  requireRole("provider", "admin", "team_member"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bundleId = Number(req.params.bundleId);
      if (!Number.isFinite(bundleId)) throw new ApiError(400, "Invalid bundle id");

      await deleteBundlePlan(bundleId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  },
);
