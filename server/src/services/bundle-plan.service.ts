import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { notifyAllBusinessOwners } from "./notification.service.js";

export interface BundlePlanRecord {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  services: string[];
  isPopular: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

interface BundlePlanRow {
  id: number;
  name: string;
  description: string;
  image_url: string;
  services: string[];
  is_popular: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const toBundlePlan = (row: BundlePlanRow): BundlePlanRecord => ({
  id: row.id,
  name: row.name,
  description: row.description,
  imageUrl: row.image_url,
  services: Array.isArray(row.services) ? row.services : [],
  isPopular: row.is_popular,
  isActive: row.is_active,
  sortOrder: row.sort_order,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listBundlePlans = async (activeOnly = false): Promise<BundlePlanRecord[]> => {
  const result = await pool.query<BundlePlanRow>(
    activeOnly
      ? `SELECT * FROM bundle_plans WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC`
      : `SELECT * FROM bundle_plans ORDER BY sort_order ASC, id ASC`,
  );
  return result.rows.map(toBundlePlan);
};

export const getBundlePlanById = async (
  id: number,
  activeOnly = false,
): Promise<BundlePlanRecord | null> => {
  const result = await pool.query<BundlePlanRow>(
    activeOnly
      ? `SELECT * FROM bundle_plans WHERE id = $1 AND is_active = TRUE`
      : `SELECT * FROM bundle_plans WHERE id = $1`,
    [id],
  );
  return result.rows[0] ? toBundlePlan(result.rows[0]) : null;
};

export const createBundlePlan = async (input: {
  name: string;
  description: string;
  imageUrl: string;
  services: string[];
  isPopular?: boolean;
}): Promise<BundlePlanRecord> => {
  const sortResult = await pool.query<{ next_order: number }>(
    `SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM bundle_plans`,
  );
  const sortOrder = sortResult.rows[0]?.next_order ?? 1;

  const result = await pool.query<BundlePlanRow>(
    `INSERT INTO bundle_plans (name, description, image_url, services, is_popular, sort_order)
     VALUES ($1, $2, $3, $4::jsonb, $5, $6)
     RETURNING *`,
    [
      input.name.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      JSON.stringify(input.services.map((s) => s.trim()).filter(Boolean)),
      Boolean(input.isPopular),
      sortOrder,
    ],
  );
  const bundle = toBundlePlan(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "New Bundle Plan",
    body: `${bundle.name} bundle plan is now available.`,
    link: `/business/bundle/${bundle.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(bundle.id),
    relatedEntityType: "bundle",
    metadata: { source: "system", entityKind: "bundle", action: "created", name: bundle.name },
  });

  return bundle;
};

export const updateBundlePlan = async (
  id: number,
  input: {
    name: string;
    description: string;
    imageUrl: string;
    services: string[];
    isPopular?: boolean;
  },
): Promise<BundlePlanRecord> => {
  const result = await pool.query<BundlePlanRow>(
    `UPDATE bundle_plans
     SET name = $2,
         description = $3,
         image_url = $4,
         services = $5::jsonb,
         is_popular = $6,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.name.trim(),
      input.description.trim(),
      input.imageUrl.trim(),
      JSON.stringify(input.services.map((s) => s.trim()).filter(Boolean)),
      Boolean(input.isPopular),
    ],
  );
  if (!result.rows[0]) throw new ApiError(404, "Bundle plan not found");
  const bundle = toBundlePlan(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: "Bundle Plan Updated",
    body: `${bundle.name} bundle plan has been updated.`,
    link: `/business/bundle/${bundle.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(bundle.id),
    relatedEntityType: "bundle",
    metadata: { source: "system", entityKind: "bundle", action: "updated", name: bundle.name },
  });

  return bundle;
};

export const toggleBundlePlanStatus = async (id: number): Promise<BundlePlanRecord> => {
  const result = await pool.query<BundlePlanRow>(
    `UPDATE bundle_plans
     SET is_active = NOT is_active, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  if (!result.rows[0]) throw new ApiError(404, "Bundle plan not found");
  const bundle = toBundlePlan(result.rows[0]);

  await notifyAllBusinessOwners({
    type: "catalog",
    title: bundle.isActive ? "Bundle Plan Now Available" : "Bundle Plan Updated",
    body: bundle.isActive
      ? `${bundle.name} bundle plan is now available.`
      : `${bundle.name} bundle plan has been updated.`,
    link: `/business/bundle/${bundle.id}`,
    senderName: "LaSan Mart",
    relatedEntityId: String(bundle.id),
    relatedEntityType: "bundle",
    metadata: { source: "system", entityKind: "bundle", action: "updated", name: bundle.name },
  });

  return bundle;
};

export const deleteBundlePlan = async (id: number): Promise<void> => {
  const result = await pool.query(`DELETE FROM bundle_plans WHERE id = $1`, [id]);
  if (result.rowCount === 0) throw new ApiError(404, "Bundle plan not found");
};
