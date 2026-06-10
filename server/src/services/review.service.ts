import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { getBusinessProfile } from "./profile.service.js";

export interface ServiceReviewRecord {
  id: string;
  businessOwnerId: string;
  projectId?: string;
  leadId?: string;
  serviceId: string;
  serviceName: string;
  categoryName?: string;
  packageName?: string;
  bundleId?: number;
  reviewerName: string;
  reviewerImage?: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

interface ReviewRow {
  id: string;
  business_owner_id: string;
  project_id: string | null;
  lead_id: string | null;
  service_id: string;
  service_name: string;
  category_name: string | null;
  package_name: string | null;
  bundle_id: number | null;
  reviewer_name: string;
  reviewer_image: string | null;
  rating: number;
  comment: string;
  created_at: Date;
}

const toReview = (row: ReviewRow): ServiceReviewRecord => ({
  id: row.id,
  businessOwnerId: row.business_owner_id,
  projectId: row.project_id ?? undefined,
  leadId: row.lead_id ?? undefined,
  serviceId: row.service_id,
  serviceName: row.service_name,
  categoryName: row.category_name ?? undefined,
  packageName: row.package_name ?? undefined,
  bundleId: row.bundle_id ?? undefined,
  reviewerName: row.reviewer_name,
  reviewerImage: row.reviewer_image ?? undefined,
  rating: row.rating,
  comment: row.comment,
  createdAt: row.created_at,
});

const parseBundleId = (serviceId: string): number | null => {
  const match = /^bundle-(\d+)$/.exec(serviceId);
  return match ? Number(match[1]) : null;
};

export const listReviews = async (filters: {
  serviceId?: string;
  bundleId?: number;
  packageName?: string;
}): Promise<ServiceReviewRecord[]> => {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.serviceId) {
    params.push(filters.serviceId);
    conditions.push(`service_id = $${params.length}`);
  } else if (filters.bundleId !== undefined) {
    params.push(filters.bundleId);
    conditions.push(`bundle_id = $${params.length}`);
  } else {
    throw new ApiError(400, "serviceId or bundleId is required");
  }

  if (filters.packageName) {
    params.push(filters.packageName);
    conditions.push(`package_name = $${params.length}`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query<ReviewRow>(
    `SELECT * FROM service_reviews ${where} ORDER BY created_at DESC`,
    params,
  );

  return result.rows.map(toReview);
};

export const submitReview = async (
  uid: string,
  input: { projectId: string; rating: number; comment: string },
): Promise<ServiceReviewRecord> => {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    throw new ApiError(400, "rating must be between 1 and 5");
  }
  const comment = input.comment.trim();
  if (!comment) throw new ApiError(400, "comment is required");

  const projectResult = await pool.query<{
    id: string;
    business_owner_id: string;
    lead_id: string | null;
    service_id: string;
    service_name: string;
    package_name: string;
    status: string;
    category_name: string | null;
  }>(
    `SELECT
      p.id,
      p.business_owner_id,
      p.lead_id,
      p.service_id,
      p.service_name,
      p.package_name,
      p.status,
      l.category_name
    FROM projects p
    LEFT JOIN leads l ON l.id = p.lead_id
    WHERE p.id = $1`,
    [input.projectId],
  );

  if (projectResult.rowCount === 0) throw new ApiError(404, "Project not found");
  const project = projectResult.rows[0];
  if (project.business_owner_id !== uid) throw new ApiError(403, "Forbidden");
  if (project.status !== "completed") {
    throw new ApiError(400, "You can only review completed projects");
  }

  const existing = await pool.query(
    "SELECT id FROM service_reviews WHERE project_id = $1",
    [input.projectId],
  );
  if ((existing.rowCount ?? 0) > 0) {
    throw new ApiError(409, "You have already submitted a review for this project");
  }

  const profile = await getBusinessProfile(uid);
  const reviewerName = profile?.fullName || profile?.businessName || "Verified Customer";
  const reviewerImage = profile?.profileImage;
  const bundleId = parseBundleId(project.service_id);

  const result = await pool.query<ReviewRow>(
    `INSERT INTO service_reviews (
      business_owner_id, project_id, lead_id, service_id, service_name,
      category_name, package_name, bundle_id, reviewer_name, reviewer_image,
      rating, comment
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *`,
    [
      uid,
      project.id,
      project.lead_id,
      project.service_id,
      project.service_name,
      project.category_name,
      project.package_name,
      bundleId,
      reviewerName,
      reviewerImage ?? null,
      input.rating,
      comment,
    ],
  );

  return toReview(result.rows[0]);
};
