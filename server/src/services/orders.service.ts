import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";

export type OrderDisplayStatus =
  | "in_enquiry"
  | "on_hold"
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface BusinessOrder {
  id: string;
  leadId: string;
  projectId?: string;
  orderRef: string;
  serviceName: string;
  packageName: string;
  date: string;
  status: OrderDisplayStatus;
  provider: string;
  canReview: boolean;
}

interface OrderRow {
  lead_id: string;
  project_id: string | null;
  service_name: string;
  package_name: string | null;
  lead_status: string;
  project_status: string | null;
  booking_status: string | null;
  created_at: Date;
  has_review: boolean;
}

const PLATFORM_PROVIDER = "LaSan Mart";

const mapOrderStatus = (
  leadStatus: string,
  projectStatus?: string | null,
  bookingStatus?: string | null,
): OrderDisplayStatus => {
  if (leadStatus === "declined") return "cancelled";
  if (leadStatus === "hold") return "on_hold";
  if (leadStatus === "new") return "in_enquiry";
  if (leadStatus === "converted") {
    const status = projectStatus || bookingStatus || "pending";
    if (status === "completed") return "completed";
    if (status === "in_progress") return "in_progress";
    if (status === "cancelled") return "cancelled";
    return "pending";
  }
  return "in_enquiry";
};

export const listOrdersForBusinessOwner = async (uid: string): Promise<BusinessOrder[]> => {
  const result = await pool.query<OrderRow>(
    `SELECT
      l.id AS lead_id,
      p.id AS project_id,
      l.service_name,
      l.package_name,
      l.status AS lead_status,
      p.status AS project_status,
      b.status AS booking_status,
      l.created_at,
      EXISTS(SELECT 1 FROM service_reviews sr WHERE sr.project_id = p.id) AS has_review
    FROM leads l
    LEFT JOIN projects p ON p.lead_id = l.id
    LEFT JOIN bookings b ON b.id = p.booking_id
    WHERE l.business_owner_id = $1
    ORDER BY l.created_at DESC`,
    [uid],
  );

  return result.rows.map((row) => {
    const status = mapOrderStatus(row.lead_status, row.project_status, row.booking_status);
    return {
      id: row.lead_id,
      leadId: row.lead_id,
      projectId: row.project_id ?? undefined,
      orderRef: `ORD-${row.lead_id.slice(0, 8).toUpperCase()}`,
      serviceName: row.service_name,
      packageName: row.package_name ?? "—",
      date: row.created_at.toISOString(),
      status,
      provider: PLATFORM_PROVIDER,
      canReview: status === "completed" && Boolean(row.project_id) && !row.has_review,
    };
  });
};

export interface ReviewPromptContext {
  projectId: string;
  serviceName: string;
  packageName: string;
  status: string;
  alreadyReviewed: boolean;
  canSubmit: boolean;
}

export const getReviewPromptContext = async (
  uid: string,
  projectId: string,
): Promise<ReviewPromptContext> => {
  const result = await pool.query<{
    id: string;
    business_owner_id: string;
    service_name: string;
    package_name: string;
    status: string;
    has_review: boolean;
  }>(
    `SELECT
      p.id,
      p.business_owner_id,
      p.service_name,
      p.package_name,
      p.status,
      EXISTS(SELECT 1 FROM service_reviews sr WHERE sr.project_id = p.id) AS has_review
    FROM projects p
    WHERE p.id = $1`,
    [projectId],
  );

  if (result.rowCount === 0) throw new ApiError(404, "Project not found");
  const row = result.rows[0];
  if (row.business_owner_id !== uid) throw new ApiError(403, "Forbidden");

  return {
    projectId: row.id,
    serviceName: row.service_name,
    packageName: row.package_name,
    status: row.status,
    alreadyReviewed: row.has_review,
    canSubmit: row.status === "completed" && !row.has_review,
  };
};
