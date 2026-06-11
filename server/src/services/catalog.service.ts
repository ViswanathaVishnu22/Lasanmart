import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { notifyAllBusinessOwners } from "./notification.service.js";

export interface ServicePackage {
  name: string;
  price: string;
  features: string[];
  popular?: boolean;
}

export interface CategoryRecord {
  id: number;
  name: string;
  icon: string;
  color: string;
  isActive: boolean;
  sortOrder: number;
  serviceCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CatalogServiceRecord {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  imageUrl: string;
  packages: ServicePackage[];
  isActive: boolean;
  isPopular: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const MAX_POPULAR_SERVICES = 5;

interface CategoryRow {
  id: number;
  name: string;
  icon: string;
  color: string;
  is_active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
  service_count?: string;
}

interface ServiceRow {
  id: number;
  category_id: number;
  name: string;
  description: string;
  image_url: string;
  packages: ServicePackage[];
  is_active: boolean;
  is_popular: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const toCategory = (row: CategoryRow): CategoryRecord => ({
  id: row.id,
  name: row.name,
  icon: row.icon,
  color: row.color,
  isActive: row.is_active,
  sortOrder: row.sort_order,
  serviceCount: row.service_count !== undefined ? Number(row.service_count) : undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toService = (row: ServiceRow): CatalogServiceRecord => ({
  id: row.id,
  categoryId: row.category_id,
  name: row.name,
  description: row.description,
  imageUrl: row.image_url,
  packages: Array.isArray(row.packages) ? row.packages : [],
  isActive: row.is_active,
  isPopular: row.is_popular ?? false,
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const assertPopularLimit = async (isPopular: boolean, excludeServiceId?: number): Promise<void> => {
  if (!isPopular) return;

  const result = await pool.query<{ count: string }>(
    excludeServiceId
      ? `SELECT COUNT(*)::text AS count FROM catalog_services
         WHERE is_popular = TRUE AND id <> $1`
      : `SELECT COUNT(*)::text AS count FROM catalog_services WHERE is_popular = TRUE`,
    excludeServiceId ? [excludeServiceId] : [],
  );

  const count = Number(result.rows[0]?.count ?? 0);
  if (count >= MAX_POPULAR_SERVICES) {
    throw new ApiError(
      400,
      `Only ${MAX_POPULAR_SERVICES} services can be shown under Popular Marketing Services`,
    );
  }
};

export const listCategories = async (activeOnly = false): Promise<CategoryRecord[]> => {
  const result = await pool.query<CategoryRow>(
    activeOnly
      ? `SELECT c.*, COUNT(s.id)::text AS service_count
         FROM service_categories c
         LEFT JOIN catalog_services s ON s.category_id = c.id AND s.is_active = TRUE
         WHERE c.is_active = TRUE
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.id ASC`
      : `SELECT c.*, COUNT(s.id)::text AS service_count
         FROM service_categories c
         LEFT JOIN catalog_services s ON s.category_id = c.id
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.id ASC`,
  );
  return result.rows.map(toCategory);
};

export const getCategoryById = async (
  id: number,
  activeOnly = false,
): Promise<CategoryRecord | null> => {
  const result = await pool.query<CategoryRow>(
    activeOnly
      ? `SELECT c.*, COUNT(s.id)::text AS service_count
         FROM service_categories c
         LEFT JOIN catalog_services s ON s.category_id = c.id AND s.is_active = TRUE
         WHERE c.id = $1 AND c.is_active = TRUE
         GROUP BY c.id`
      : `SELECT c.*, COUNT(s.id)::text AS service_count
         FROM service_categories c
         LEFT JOIN catalog_services s ON s.category_id = c.id
         WHERE c.id = $1
         GROUP BY c.id`,
    [id],
  );
  return result.rows[0] ? toCategory(result.rows[0]) : null;
};

export const createCategory = async (input: {
  name: string;
  icon: string;
  color: string;
}): Promise<CategoryRecord> => {
  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM service_categories`,
  );
  const sortOrder = sortResult.rows[0]?.next_order ?? 1;

  const result = await pool.query<CategoryRow>(
    `INSERT INTO service_categories (name, icon, color, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [input.name.trim(), input.icon.trim(), input.color.trim(), sortOrder],
  );
  const category = toCategory({ ...result.rows[0], service_count: "0" });

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "New Marketing Category",
    body: `${category.name} is now available to browse.`,
    link: `/business/category/${category.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(category.id),
    relatedEntityType: "category",
    metadata: { source: "system", entityKind: "category", action: "created", name: category.name },
  });

  return category;
};

export const updateCategory = async (
  id: number,
  input: { name: string; icon: string; color: string },
): Promise<CategoryRecord> => {
  const result = await pool.query<CategoryRow>(
    `UPDATE service_categories
     SET name = $2, icon = $3, color = $4, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, input.name.trim(), input.icon.trim(), input.color.trim()],
  );
  if (!result.rows[0]) throw new ApiError(404, "Category not found");
  const category = toCategory(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "Category Updated",
    body: `${category.name} has been updated.`,
    link: `/business/category/${category.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(category.id),
    relatedEntityType: "category",
    metadata: { source: "system", entityKind: "category", action: "updated", name: category.name },
  });

  return category;
};

export const toggleCategoryStatus = async (id: number): Promise<CategoryRecord> => {
  const result = await pool.query<CategoryRow>(
    `UPDATE service_categories
     SET is_active = NOT is_active, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  if (!result.rows[0]) throw new ApiError(404, "Category not found");
  const category = toCategory(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: category.isActive ? "Category Now Available" : "Category Updated",
    body: category.isActive
      ? `${category.name} is now available to browse.`
      : `${category.name} has been updated.`,
    link: `/business/category/${category.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(category.id),
    relatedEntityType: "category",
    metadata: { source: "system", entityKind: "category", action: "updated", name: category.name },
  });

  return category;
};

export const deleteCategory = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM service_categories WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Category not found");
};

export const listServicesForCategory = async (
  categoryId: number,
  activeOnly = false,
): Promise<CatalogServiceRecord[]> => {
  const category = await getCategoryById(categoryId, activeOnly);
  if (!category) return [];

  const result = await pool.query<ServiceRow>(
    activeOnly
      ? `SELECT * FROM catalog_services
         WHERE category_id = $1 AND is_active = TRUE
         ORDER BY sort_order ASC, id ASC`
      : `SELECT * FROM catalog_services
         WHERE category_id = $1
         ORDER BY sort_order ASC, id ASC`,
    [categoryId],
  );
  return result.rows.map(toService);
};

export const getServiceById = async (
  id: number,
  activeOnly = false,
): Promise<CatalogServiceRecord | null> => {
  const result = await pool.query<ServiceRow>(
    activeOnly
      ? `SELECT s.* FROM catalog_services s
         INNER JOIN service_categories c ON c.id = s.category_id
         WHERE s.id = $1 AND s.is_active = TRUE AND c.is_active = TRUE`
      : `SELECT * FROM catalog_services WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? toService(result.rows[0]) : null;
};

export const listPopularServices = async (activeOnly = true): Promise<CatalogServiceRecord[]> => {
  const result = await pool.query<ServiceRow>(
    activeOnly
      ? `SELECT s.* FROM catalog_services s
         INNER JOIN service_categories c ON c.id = s.category_id
         WHERE s.is_popular = TRUE AND s.is_active = TRUE AND c.is_active = TRUE
         ORDER BY s.sort_order ASC, s.id ASC
         LIMIT ${MAX_POPULAR_SERVICES}`
      : `SELECT s.* FROM catalog_services s
         WHERE s.is_popular = TRUE
         ORDER BY s.sort_order ASC, s.id ASC
         LIMIT ${MAX_POPULAR_SERVICES}`,
  );
  return result.rows.map(toService);
};

export const listAllServices = async (activeOnly = false): Promise<CatalogServiceRecord[]> => {
  const result = await pool.query<ServiceRow>(
    activeOnly
      ? `SELECT s.* FROM catalog_services s
         INNER JOIN service_categories c ON c.id = s.category_id
         WHERE s.is_active = TRUE AND c.is_active = TRUE
         ORDER BY c.sort_order ASC, s.sort_order ASC, s.id ASC`
      : `SELECT s.* FROM catalog_services s
         INNER JOIN service_categories c ON c.id = s.category_id
         ORDER BY c.sort_order ASC, s.sort_order ASC, s.id ASC`,
  );
  return result.rows.map(toService);
};

export const createService = async (input: {
  categoryId: number;
  name: string;
  description: string;
  imageUrl: string;
  packages: ServicePackage[];
  isPopular?: boolean;
}): Promise<CatalogServiceRecord> => {
  const category = await getCategoryById(input.categoryId);
  if (!category) throw new ApiError(404, "Category not found");

  await assertPopularLimit(Boolean(input.isPopular));

  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order
     FROM catalog_services WHERE category_id = $1`,
    [input.categoryId],
  );
  const sortOrder = sortResult.rows[0]?.next_order ?? 1;

  const result = await pool.query<ServiceRow>(
    `INSERT INTO catalog_services (category_id, name, description, image_url, packages, is_popular, sort_order)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
     RETURNING *`,
    [
      input.categoryId,
      input.name.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      JSON.stringify(input.packages),
      Boolean(input.isPopular),
      sortOrder,
    ],
  );
  const service = toService(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "New Service Available",
    body: `${service.name} is now available under ${category.name}.`,
    link: `/business/service/${service.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(service.id),
    relatedEntityType: "service",
    metadata: {
      source: "system",
      entityKind: "service",
      action: "created",
      name: service.name,
      categoryName: category.name,
    },
  });

  return service;
};

export const updateService = async (
  id: number,
  input: {
    categoryId: number;
    name: string;
    description: string;
    imageUrl: string;
    packages: ServicePackage[];
    isPopular?: boolean;
  },
): Promise<CatalogServiceRecord> => {
  const category = await getCategoryById(input.categoryId);
  if (!category) throw new ApiError(404, "Category not found");

  await assertPopularLimit(Boolean(input.isPopular), id);

  const result = await pool.query<ServiceRow>(
    `UPDATE catalog_services
     SET category_id = $2,
         name = $3,
         description = $4,
         image_url = $5,
         packages = $6::jsonb,
         is_popular = $7,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.categoryId,
      input.name.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      JSON.stringify(input.packages),
      Boolean(input.isPopular),
    ],
  );
  if (!result.rows[0]) throw new ApiError(404, "Service not found");
  const service = toService(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "Service Updated",
    body: `${service.name} under ${category.name} has been updated.`,
    link: `/business/service/${service.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(service.id),
    relatedEntityType: "service",
    metadata: {
      source: "system",
      entityKind: "service",
      action: "updated",
      name: service.name,
      categoryName: category.name,
    },
  });

  return service;
};

export const toggleServiceStatus = async (id: number): Promise<CatalogServiceRecord> => {
  const result = await pool.query<ServiceRow>(
    `UPDATE catalog_services
     SET is_active = NOT is_active, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  if (!result.rows[0]) throw new ApiError(404, "Service not found");
  const service = toService(result.rows[0]);
  const category = await getCategoryById(service.categoryId);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: service.isActive ? "Service Now Available" : "Service Updated",
    body: service.isActive
      ? `${service.name} is now available${category ? ` under ${category.name}` : ""}.`
      : `${service.name} has been updated.`,
    link: `/business/service/${service.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(service.id),
    relatedEntityType: "service",
    metadata: {
      source: "system",
      entityKind: "service",
      action: "updated",
      name: service.name,
      categoryName: category?.name,
    },
  });

  return service;
};

export const deleteService = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM catalog_services WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Service not found");
};
