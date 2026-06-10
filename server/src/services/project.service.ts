import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { createBooking, updateBookingStatus, type BookingStatus } from "./booking.service.js";
import { notifyUser } from "./notification.service.js";

export type ProjectStatus = "pending" | "in_progress" | "completed";

export interface ProjectRecord {
  id: string;
  leadId?: string;
  bookingId?: string;
  businessOwnerId: string;
  providerId: string;
  companyName: string;
  serviceName: string;
  serviceId: string;
  packageName: string;
  status: ProjectStatus;
  description: string;
  allottedName: string;
  allottedPhone: string;
  bookedAt: Date;
  startedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface ProjectRow {
  id: string;
  lead_id: string | null;
  booking_id: string | null;
  business_owner_id: string;
  provider_id: string;
  company_name: string;
  service_name: string;
  service_id: string;
  package_name: string;
  status: ProjectStatus;
  description: string;
  allotted_name: string;
  allotted_phone: string;
  booked_at: Date;
  started_at: Date;
  created_at: Date;
  updated_at: Date;
}

const toProject = (row: ProjectRow): ProjectRecord => ({
  id: row.id,
  leadId: row.lead_id ?? undefined,
  bookingId: row.booking_id ?? undefined,
  businessOwnerId: row.business_owner_id,
  providerId: row.provider_id,
  companyName: row.company_name,
  serviceName: row.service_name,
  serviceId: row.service_id,
  packageName: row.package_name,
  status: row.status,
  description: row.description,
  allottedName: row.allotted_name,
  allottedPhone: row.allotted_phone,
  bookedAt: row.booked_at,
  startedAt: row.started_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const projectStatusToBookingStatus = (status: ProjectStatus): BookingStatus => {
  switch (status) {
    case "in_progress":
      return "in_progress";
    case "completed":
      return "completed";
    default:
      return "pending";
  }
};

export const bookingStatusToDisplay = (status: BookingStatus): string => {
  switch (status) {
    case "in_progress":
      return "In Progress";
    case "completed":
      return "Completed";
    case "pending":
      return "Pending";
    default:
      return status;
  }
};

export const projectStatusToDisplay = (status: ProjectStatus): string => {
  switch (status) {
    case "in_progress":
      return "In Progress";
    case "completed":
      return "Completed";
    default:
      return "Pending";
  }
};

export const displayToProjectStatus = (label: string): ProjectStatus => {
  const normalized = label.toLowerCase().replace(/\s+/g, "_");
  if (normalized === "in_progress") return "in_progress";
  if (normalized === "completed") return "completed";
  return "pending";
};

const assertProviderAccess = async (projectId: string, actorUid: string): Promise<ProjectRow> => {
  const result = await pool.query<ProjectRow>("SELECT * FROM projects WHERE id = $1", [projectId]);
  if (result.rowCount === 0) throw new ApiError(404, "Project not found");
  const project = result.rows[0];
  if (project.provider_id !== actorUid) {
    throw new ApiError(403, "Forbidden");
  }
  return project;
};

export const listProjectsForProvider = async (providerId: string): Promise<ProjectRecord[]> => {
  const result = await pool.query<ProjectRow>(
    `SELECT * FROM projects WHERE provider_id = $1 ORDER BY started_at DESC`,
    [providerId],
  );
  return result.rows.map(toProject);
};

export const getProjectById = async (projectId: string, actorUid: string): Promise<ProjectRecord> => {
  const row = await assertProviderAccess(projectId, actorUid);
  return toProject(row);
};

export const createProjectFromLead = async (input: {
  leadId: string;
  businessOwnerId: string;
  providerId: string;
  companyName: string;
  serviceName: string;
  serviceId: string;
  packageName: string;
  bookedAt: Date;
}): Promise<ProjectRecord> => {
  const booking = await createBooking(input.businessOwnerId, {
    providerId: input.providerId,
    serviceId: input.serviceId,
    serviceName: input.serviceName,
    packageName: input.packageName,
    amount: 0,
  });

  const result = await pool.query<ProjectRow>(
    `INSERT INTO projects (
      lead_id, booking_id, business_owner_id, provider_id, company_name,
      service_name, service_id, package_name, status, booked_at, started_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9, NOW())
    RETURNING *`,
    [
      input.leadId,
      booking.id,
      input.businessOwnerId,
      input.providerId,
      input.companyName,
      input.serviceName,
      input.serviceId,
      input.packageName,
      input.bookedAt,
    ],
  );

  return toProject(result.rows[0]);
};

export const updateProject = async (
  projectId: string,
  actorUid: string,
  input: {
    status?: ProjectStatus;
    description?: string;
    allottedName?: string;
    allottedPhone?: string;
  },
): Promise<ProjectRecord> => {
  const existing = await assertProviderAccess(projectId, actorUid);

  const status = input.status ?? existing.status;
  const description = input.description ?? existing.description;
  const allottedName = input.allottedName ?? existing.allotted_name;
  const allottedPhone = input.allottedPhone ?? existing.allotted_phone;

  const result = await pool.query<ProjectRow>(
    `UPDATE projects SET
      status = $1,
      description = $2,
      allotted_name = $3,
      allotted_phone = $4,
      updated_at = NOW()
    WHERE id = $5
    RETURNING *`,
    [status, description, allottedName, allottedPhone, projectId],
  );

  if (existing.booking_id) {
    await updateBookingStatus(existing.booking_id, projectStatusToBookingStatus(status));
  }

  if (status === "completed" && existing.status !== "completed") {
    await notifyUser(existing.business_owner_id, {
      type: "project",
      title: "Project Completed — Leave a Review",
      body: `Your ${existing.service_name} project is complete. Rate your experience with up to 5 stars.`,
      link: `/business/review/${projectId}`,
      senderName: "LaSan Mart",
      relatedEntityId: projectId,
      relatedEntityType: "project",
      metadata: { source: "system", serviceName: existing.service_name },
    });
  }

  return toProject(result.rows[0]);
};
