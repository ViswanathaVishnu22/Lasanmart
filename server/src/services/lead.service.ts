import { pool } from "../db/pool.js";
import { ApiError } from "../middleware/error.middleware.js";
import { notifyUser } from "./notification.service.js";
import { createProjectFromLead } from "./project.service.js";

export type LeadStatus = "new" | "hold" | "converted" | "declined";

export interface LeadRecord {
  id: string;
  businessOwnerId: string;
  providerId: string;
  serviceId: string;
  clientName: string;
  contactName?: string;
  companyName?: string;
  serviceName: string;
  categoryName?: string;
  packageName?: string;
  location: string;
  platformLead: boolean;
  status: LeadStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface LeadRow {
  id: string;
  business_owner_id: string;
  provider_id: string;
  service_id: string;
  client_name: string;
  contact_name: string | null;
  company_name: string | null;
  service_name: string;
  category_name: string | null;
  package_name: string | null;
  location: string;
  platform_lead: boolean;
  status: LeadStatus;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

const toLead = (row: LeadRow): LeadRecord => ({
  id: row.id,
  businessOwnerId: row.business_owner_id,
  providerId: row.provider_id,
  serviceId: row.service_id,
  clientName: row.client_name,
  contactName: row.contact_name ?? undefined,
  companyName: row.company_name ?? undefined,
  serviceName: row.service_name,
  categoryName: row.category_name ?? undefined,
  packageName: row.package_name ?? undefined,
  location: row.location,
  platformLead: row.platform_lead,
  status: row.status,
  notes: row.notes ?? undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const STAFF_ROLES = new Set(["provider", "admin", "team_member"]);

const assertLeadAccess = (lead: LeadRow, actorUid: string, actorRole?: string): void => {
  const isStaff = actorRole ? STAFF_ROLES.has(actorRole) : false;
  if (isStaff && (lead.provider_id === actorUid || lead.platform_lead)) return;
  if (lead.provider_id === actorUid || lead.business_owner_id === actorUid) return;
  throw new ApiError(403, "Forbidden");
};

export interface CreateLeadPayload {
  providerId: string;
  serviceId: string;
  clientName: string;
  serviceName: string;
  location: string;
  notes?: string;
}

export const createLead = async (
  businessOwnerId: string,
  payload: CreateLeadPayload,
): Promise<LeadRecord> => {
  const result = await pool.query<LeadRow>(
    `INSERT INTO leads (
      business_owner_id, provider_id, service_id, client_name, service_name, location, notes, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'new')
    RETURNING *`,
    [
      businessOwnerId,
      payload.providerId,
      payload.serviceId,
      payload.clientName,
      payload.serviceName,
      payload.location,
      payload.notes ?? null,
    ],
  );
  return toLead(result.rows[0]);
};

export const listLeadsForProvider = async (providerId: string): Promise<LeadRecord[]> => {
  const result = await pool.query<LeadRow>(
    `SELECT * FROM leads
     WHERE (provider_id = $1 OR platform_lead = TRUE)
       AND status IN ('new', 'hold')
     ORDER BY
       CASE status WHEN 'new' THEN 0 WHEN 'hold' THEN 1 ELSE 2 END,
       CASE WHEN status = 'hold' THEN updated_at ELSE created_at END DESC`,
    [providerId],
  );
  return result.rows.map(toLead);
};

export const listLeadsForBusinessOwner = async (businessOwnerId: string): Promise<LeadRecord[]> => {
  const result = await pool.query<LeadRow>(
    `SELECT * FROM leads WHERE business_owner_id = $1 ORDER BY created_at DESC`,
    [businessOwnerId],
  );
  return result.rows.map(toLead);
};

export const updateLeadStatus = async (
  leadId: string,
  actorUid: string,
  status: LeadStatus,
  actorRole?: string,
): Promise<LeadRecord> => {
  const existing = await pool.query<LeadRow>("SELECT * FROM leads WHERE id = $1", [leadId]);
  if (existing.rowCount === 0) throw new ApiError(404, "Lead not found");

  const lead = existing.rows[0];
  assertLeadAccess(lead, actorUid, actorRole);

  if (status === "hold" && lead.status !== "new" && lead.status !== "hold") {
    throw new ApiError(400, "Only active leads can be put on hold");
  }

  const result = await pool.query<LeadRow>(
    `UPDATE leads SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, leadId],
  );
  return toLead(result.rows[0]);
};

export const convertLead = async (
  leadId: string,
  actorUid: string,
  actorRole?: string,
): Promise<{ lead: LeadRecord; projectId: string }> => {
  const existing = await pool.query<LeadRow>("SELECT * FROM leads WHERE id = $1", [leadId]);
  if (existing.rowCount === 0) throw new ApiError(404, "Lead not found");

  const lead = existing.rows[0];
  assertLeadAccess(lead, actorUid, actorRole);

  if (lead.status === "converted") {
    throw new ApiError(400, "Lead is already converted");
  }

  const companyName = lead.company_name?.trim() || lead.client_name;
  const packageName = lead.package_name?.trim() || "Standard";

  const project = await createProjectFromLead({
    leadId: lead.id,
    businessOwnerId: lead.business_owner_id,
    providerId: actorUid,
    companyName,
    serviceName: lead.service_name,
    serviceId: lead.service_id,
    packageName,
    bookedAt: lead.created_at,
  });

  const result = await pool.query<LeadRow>(
    `UPDATE leads SET status = 'converted', updated_at = NOW() WHERE id = $1 RETURNING *`,
    [leadId],
  );

  await notifyUser(lead.business_owner_id, {
    type: "project",
    title: "Enquiry Converted to Project",
    body: `Your enquiry for ${lead.service_name}${packageName !== "Standard" ? ` (${packageName})` : ""} has been accepted and is now an active project.`,
    link: "/business/orders",
    senderName: "LaSan Mart",
    relatedEntityId: project.id,
    relatedEntityType: "project",
    metadata: {
      source: "system",
      serviceName: lead.service_name,
      packageName,
      leadId: lead.id,
    },
  });

  return { lead: toLead(result.rows[0]), projectId: project.id };
};
